// One-time Atlas migration. Old databases are used only for reading accounts.
const { mongo: { ObjectId } } = require('mongoose');
const bcrypt = require('bcryptjs');
const catalog = require('./showroom.json');
const mongoose = require('../utils/MongooseUtil');
const target = 'tpv_auto';

function check(ok, message) {
    if (!ok) throw new Error(message, { cause: 'validation' });
}

async function photoFor({ name, photo }) {
    const url = new URL(photo);
    check(url.protocol === 'https:' && ['www.toyota.com.vn', 'cdn.honda.com.vn', 'mazdamotors.vn'].includes(url.hostname), 'Unknown image source');
    const response = await fetch(url, { signal: AbortSignal.timeout(25000), redirect: 'error' });
    check(response.ok, 'Photo unavailable for ' + name);
    const bytes = Buffer.from(await response.arrayBuffer());
    const image = bytes.toString('base64');
    check(bytes.length > 2000 && bytes.length < 5000000 && /^(iVBOR|\/9j\/|UklGR)/.test(image), 'Invalid photo for ' + name);
    return image;
}

function distinct(rows, key) {
    const values = rows.map(row => String(row[key] || '').trim().toLowerCase());
    check(!values.includes('') && new Set(values).size === values.length, 'Missing or duplicate ' + key);
}

const indexes = {
    admins: [{ key: { username: 1 }, unique: true }],
    customers: [{ key: { username: 1 }, unique: true }, { key: { email: 1 }, unique: true }],
    carts: [{ key: { 'customer._id': 1 }, unique: true }],
    orders: [{ key: { 'customer._id': 1, cdate: -1 } }, { key: { status: 1, cdate: -1 } }],
    categories: [{ key: { name: 1 }, unique: true }],
    products: [{ key: { cdate: -1, _id: 1 } }, { key: { 'category._id': 1, cdate: -1, _id: 1 } },
        { key: { price: 1, _id: 1 } }, { key: { brand: 1, cdate: -1, _id: 1 } }]
};

async function run() {
    await mongoose.connection.asPromise();
    const client = mongoose.connection.getClient();
    const db = client.db(target);
    const collections = await db.listCollections({}, { nameOnly: true }).toArray();
    for (const { name } of collections) {
        check(Object.hasOwn(indexes, name) && !(await db.collection(name).findOne({}, { projection: { _id: 1 } })),
            'Target already in use. No data replaced.');
    }

    distinct(catalog, 'name');
    const categories = [...new Set(catalog.map(car => car.category))].sort()
        .map(name => ({ _id: new ObjectId(), name }));
    const products = [];
    const now = Date.now();
    for (let i = 0; i < catalog.length; i += 4) {
        const batch = await Promise.all(catalog.slice(i, i + 4).map(async (car, offset) => {
            const { photo, category, ...spec } = car;
            check(Number.isSafeInteger(car.price) && car.price > 0 && car.seats > 0, 'Invalid vehicle');
            return { ...spec, _id: new ObjectId(), cdate: now - i - offset, sample: true,
                category: categories.find(c => c.name === category), image: await photoFor(car) };
        }));
        products.push(...batch);
    }
    const admins = await client.db('shoppingOnline').collection('admins')
        .find({}, { projection: { username: 1, password: 1 } }).toArray();
    check(admins.length === 1, 'Review administrator list');
    for (const admin of admins) {
        check(typeof admin.password === 'string' && admin.password.length, 'Missing admin password');
        if (!/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(admin.password)) {
            admin.password = await bcrypt.hash(admin.password, 12);
        }
    }
    const customers = [];
    for (const name of ['shoppingOnline', 'test']) {
        const accounts = await client.db(name).collection('customers').find({ active: 1 },
            { projection: { username: 1, password: 1, name: 1, phone: 1, email: 1, active: 1 } }).toArray();
        customers.push(...accounts);
    }
    for (const key of ['username', 'email', '_id']) distinct(customers, key);
    check(customers.every(c => typeof c.password === 'string' && c.password), 'Missing customer login data');
    const rows = { admins, customers, categories, products };
    console.log(target, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.length])));
    if (process.argv[2] !== '--apply') return console.log('Preview only. No changes.');
    for (const [name, specs] of Object.entries(indexes)) {
        await db.collection(name).createIndexes(specs);
    }
    await client.withSession(session => session.withTransaction(async () => {
        for (const name of Object.keys(indexes)) {
            check(!(await db.collection(name).findOne({}, { session, projection: { _id: 1 } })), 'Target no longer empty');
        }
        for (const [name, docs] of Object.entries(rows)) {
            if (docs.length) await db.collection(name).insertMany(docs, { session });
        }
    }));
    console.log('Showroom initialized.');
}

run().catch(err => {
    console.error(err.cause === 'validation' ? err.message : [err.name, err.code, err.codeName, err.cause?.code]);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
