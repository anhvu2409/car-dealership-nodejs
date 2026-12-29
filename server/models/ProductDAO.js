const references = require('../utils/vehicleReferences.json');
const { Activity, Notice, Unit, Image } = require('./Market');
const mongoose = require('mongoose');
const { Product, Category, Order, VehiclePhoto, Cart, Preferences } = require('./Models');
const { searchKey, decodePhoto } = require('../utils/vehicle');

async function currentCategories(products) {
  const managed = products.filter((p) => p.managed).map((p) => p._id);
  if (managed.length) {
    const available = await Unit.distinct('product', {
      product: { $in: managed },
      soldAt: null,
      order: null,
      $or: [{ until: null }, { until: { $lte: new Date() } }],
    });
    const ids = new Set(available.map(String));
    for (const car of products) if (car.managed) car.available = ids.has(String(car._id));
  }
  const ids = [...new Set(products.map((p) => p.category?._id?.toString()).filter(Boolean))];
  if (!ids.length) return products;
  const categories = await Category.find({ _id: { $in: ids } }).lean();
  const byId = new Map(categories.map((c) => [String(c._id), c]));
  return products.map((product) => ({
    ...product,
    reference: Object.hasOwn(references, product.name) ? references[product.name] : undefined,
    category: byId.get(String(product.category?._id)) || product.category,
  }));
}

async function photo(_id) {
  const entry = await VehiclePhoto.findById(_id);
  if (entry) return { mime: entry.mime, bytes: Buffer.from(entry.bytes) };
  const legacy = await Product.findById(_id).select('+image').lean();
  return decodePhoto(legacy?.image);
}

async function save({ image, category, _id, ...fields }) {
  const decoded = decodePhoto(image);
  if (!decoded) return null;
  const id = _id || new mongoose.Types.ObjectId();
  return mongoose.connection.transaction(async (session) => {
    if (!(await Category.exists({ _id: category._id }).session(session))) return null;
    const priceChange = {};
    if (_id) {
      const previous = await Product.findById(id).select('price +priceLog').session(session);
      if (previous && previous.price !== fields.price) {
        const points = [];
        if (previous.priceLog?.at(-1)?.price !== previous.price)
          points.push({ at: null, price: previous.price });
        points.push({ at: new Date(), price: fields.price });
        priceChange.$push = { priceLog: { $each: points } };
      }
      if (previous && previous.price > fields.price) {
        const ids = await Activity.distinct('_id', { watch: id }).session(session);
        if (ids.length)
          await Notice.insertMany(
            ids.map((customer) => ({
              customer,
              read: false,
              link: '/product/' + id,
              text: fields.name + ' giảm giá còn ' + fields.price.toLocaleString('vi-VN') + ' đ.',
            })),
            { session },
          );
      }
    }
    const values = {
      ...fields,
      ...(!_id ? { priceLog: [{ at: new Date(), price: fields.price }] } : {}),
      category: { _id: category._id },
      searchKey: searchKey(fields),
    };
    const product = await Product.findOneAndUpdate(
      { _id: id },
      { $set: values, $unset: { image: 1 }, ...priceChange },
      { upsert: !_id, new: true, session, runValidators: true },
    ).lean();
    if (!product) return null;
    await VehiclePhoto.updateOne(
      { _id: id },
      { $set: decoded },
      { upsert: true, session, runValidators: true },
    );
    return { ...product, category };
  });
}

module.exports = {
  currentCategories,
  photo,
  save,
  count: () => Product.countDocuments(),
  async page(offset, size) {
    const products = await Product.find().sort({ _id: 1 }).skip(offset).limit(size).lean();
    const photos = await VehiclePhoto.find({ _id: { $in: products.map((p) => p._id) } });
    const byId = new Map(photos.map((p) => [String(p._id), p.bytes.toString('base64')]));
    const rows = await currentCategories(products);
    return Promise.all(
      rows.map(async (p) => ({
        ...p,
        image: byId.get(String(p._id)) || (await photo(p._id))?.bytes.toString('base64') || '',
      })),
    );
  },
  async delete(_id) {
    return mongoose.connection.transaction(async (session) => {
      if (await Unit.exists({ product: _id }).session(session))
        throw Object.assign(new Error('stock'), { stock: true });
      await Image.deleteMany({ product: _id }, { session });
      await Activity.updateMany(
        { $or: [{ watch: _id }, { recent: _id }] },
        { $pull: { watch: _id, recent: _id } },
        { session },
      );
      const product = await Product.findByIdAndDelete(_id, { session });
      if (!product) return null;
      await VehiclePhoto.deleteOne({ _id }, { session });
      await Preferences.updateMany(
        { $or: [{ saved: _id }, { compare: _id }] },
        { $pull: { saved: _id, compare: _id } },
        { session },
      );
      await Cart.updateMany(
        { 'items.product._id': _id },
        { $pull: { items: { 'product._id': _id } } },
        { session },
      );
      return product;
    });
  },
  async selectByID(_id) {
    if (!mongoose.isObjectIdOrHexString(_id)) return null;
    const product = await Product.findById(_id).lean();
    return product ? (await currentCategories([product]))[0] : null;
  },
  async selectTopNew(top) {
    return currentCategories(await Product.find().sort({ cdate: -1, _id: 1 }).limit(top).lean());
  },
  async selectTopHot(top) {
    const items = await Order.aggregate([
      { $match: { status: { $in: ['APPROVED', 'Approved', 'Shipped', 'Delivered'] } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product._id', sum: { $sum: '$items.quantity' } } },
      { $sort: { sum: -1 } },
      { $limit: top },
    ]);
    const ids = items.map((i) => i._id);
    const products = await Product.find({ _id: { $in: ids } }).lean();
    const byId = new Map(products.map((p) => [String(p._id), p]));
    return currentCategories(ids.map((id) => byId.get(String(id))).filter(Boolean));
  },
  async selectByCatID(cid) {
    if (!mongoose.isObjectIdOrHexString(cid)) return [];
    return currentCategories(await Product.find({ 'category._id': cid }).lean());
  },
  async selectByKeyword(keyword) {
    const escaped = keyword.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return currentCategories(await Product.find({ name: new RegExp(escaped, 'i') }).lean());
  },
};
