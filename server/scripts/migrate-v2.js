if (require.main === module) require('mongoose').set({ autoCreate: false, autoIndex: false });
const { decodePhoto, searchKey } = require('../utils/vehicle');
const { itemRefs } = require('../models/CartDAO');

function check(value, message) {
    if (!value) throw new Error(message, { cause: 'migration' });
}

// Preparations are idempotent. Only the transaction below writes business records.
async function migrate(client, apply = false) {
    const db = client.db('tpv_auto');
    const backup = client.db('tpv_auto_backup_v1');
    const products = db.collection('products');
    const photos = db.collection('vehicle_photos');
    const carts = db.collection('carts');
    const history = db.collection('schema_migrations');
    const key = { _id: 'v2-vehicle-refs' };
    if (await history.findOne(key)) return { applied: false, alreadyMigrated: true };
    check(await products.countDocuments() > 0, 'No source vehicles.');
    for (const name of ['products','carts']) {
        check(!(await backup.collection(name).findOne({}, {projection:{_id:1}})), 'Backup already populated, stopping.');
    }

    if (apply) {
        for (const [database, names] of [[db, ['vehicle_photos','schema_migrations','preferences']],
            [backup, ['products','carts']]]) {
            const existing = await database.listCollections({}, { nameOnly: true }).toArray();
            for (const name of names) {
                if (!existing.some(c => c.name === name)) await database.createCollection(name);
            }
        }
        await products.createIndex({ fuel: 1, seats: 1, price: 1 });
        await db.collection('inquiries').createIndex({ customerId: 1, createdAt: -1 });
        await db.collection('inquiries').createIndex({ status: 1, createdAt: -1 });
    }

    return client.withSession(session => session.withTransaction(async () => {
        const opts = { session };
        const categories = new Set((await db.collection('categories').distinct('_id', {}, opts)).map(String));
        const cars = await products.find({}, opts).toArray();
        const ids = new Set(cars.map(car => String(car._id)));
        const cartRows = await carts.find({}, opts).toArray();
        const todo = cars.map(car => {
            const decoded = decodePhoto(car.image);
            check(decoded && categories.has(String(car.category?._id)), 'Invalid category or photo. No migration.');
            check(Number.isSafeInteger(car.price) && car.price > 0, 'Invalid price.');
            return { _id: car._id, ...decoded };
        });
        const refs = cartRows.map(cart => {
            const items = itemRefs(cart.items);
            check(cart.customer?._id && items && items.every(row => ids.has(String(row.product._id))),
                'Review cart references before migrating.');
            return { _id: cart._id, customer: { _id: cart.customer._id }, items, cdate: cart.cdate };
        });
        const summary = { vehicles: cars.length, photos: todo.length, carts: refs.length,
            items: refs.reduce((n,c) => n + c.items.length, 0) };
        if (!apply) return { ...summary, applied: false };
        await backup.collection('products').insertMany(cars, opts);
        if (cartRows.length) await backup.collection('carts').insertMany(cartRows, opts);
        await photos.insertMany(todo, opts);
        const result = await products.bulkWrite(cars.map(car => ({ updateOne: {
            filter: { _id: car._id },
            update: { $set: { category: { _id: car.category._id }, searchKey: searchKey(car) }, $unset: { image: 1 } }
        } })), opts);
        check(result.matchedCount === cars.length, 'Vehicle count mismatch.');
        if (refs.length) await carts.bulkWrite(refs.map(row => ({ replaceOne: { filter: { _id: row._id }, replacement: row } })), opts);
        const persisted = await photos.find({},opts).toArray();
        const bytes = new Map(persisted.map(p=>[String(p._id),p.bytes.buffer]));
        check(todo.every(photo=>photo.bytes.equals(bytes.get(String(photo._id)))), 'Photo check failed.');
        await history.insertOne({ ...key, ...summary, appliedAt: new Date() }, opts);
        return { ...summary, applied: true };
    }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } }));
}

if (require.main === module) {
    const mongoose = require('../utils/MongooseUtil');
    mongoose.connection.asPromise().then(() => {
        check(mongoose.connection.name === 'tpv_auto', 'Expected tpv_auto.');
        return migrate(mongoose.connection.getClient(), process.argv[2] === '--apply');
    }).then(console.log).catch(err => {
        console.error(err.cause === 'migration' ? err.message : [err.name,err.code,err.codeName]);
        process.exitCode = 1;
    }).finally(() => mongoose.disconnect());
}
module.exports = migrate;
