const mongoose = require('mongoose');
const { Cart, Product } = require('./Models');

function itemRefs(items) {
    if (!Array.isArray(items) || items.length > 200) return null;
    const refs = [];
    const seen = new Set();
    for (const row of items) {
        const id = row?.product?._id ?? row?._id;
        if (!mongoose.isObjectIdOrHexString(id) || seen.has(String(id).toLowerCase()) ||
            !Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > 99) return null;
        seen.add(String(id).toLowerCase());
        refs.push({ product: { _id: new mongoose.Types.ObjectId(id) }, quantity: row.quantity });
    }
    return refs;
}

async function hydrate(items) {
    if (!items.length) return [];
    const cars = await Product.find({ _id: { $in: items.map(row => row.product._id) } }).select('name price').lean();
    const byId = new Map(cars.map(car => [String(car._id), car]));
    return items.map(row => ({ product: byId.get(String(row.product._id)), quantity: row.quantity }))
        .filter(row => row.product);
}

async function getCart(customerId) {
    const cart = await Cart.findOne({ 'customer._id': customerId }).lean();
    return { items: await hydrate(cart?.items || []) };
}

async function updateCart(customerId, items) {
    const refs = itemRefs(items);
    if (!refs) return null;
    const result = await hydrate(refs);
    if (result.length !== refs.length) return null;
    await Cart.updateOne({ 'customer._id': customerId },
        { $set: { items: refs, cdate: Date.now() } }, { upsert: true, runValidators: true });
    return { items: result };
}

async function clearCart(customerId) {
    await Cart.updateOne({ 'customer._id': customerId }, { $set: { items: [], cdate: Date.now() } });
}

module.exports = { itemRefs, getCart, updateCart, clearCart };
