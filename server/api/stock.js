const router = require('express').Router();
const { Product } = require('../models/Models');
const { Image, Unit, Hold, notify } = require('../models/Market');
const verify = require('../utils/verifyCustomer');
const { check, number, text, wrap, oid } = require('./common');
const { decodePhoto } = require('../utils/vehicle');
const payments = require('../utils/payments');

router.get(
  '/customer/products/:id/prices',
  wrap(async (req, res) => {
    const car = await Product.findById(oid(req.params.id)).select('price +priceLog').lean();
    check(car, 'Xe không tồn tại.', 404);
    const points = car.priceLog || [];
    if (points.at(-1)?.price !== car.price) points.push({ at: null, price: car.price });
    res.set('Cache-Control', 'no-store').json(points);
  }),
);
router.patch(
  '/admin/specs/:id',
  wrap(async (req, res) => {
    const body = req.body,
      fields = {};
    for (const key of [
      'engine',
      'transmission',
      'drivetrain',
      'color',
      'origin',
      'dimensions',
      'inspection',
      'description',
      'descriptionEn',
      'equipment',
      'safety',
      'warranty',
    ]) {
      if (key in body)
        fields[key] = text(
          body[key],
          ['engine', 'transmission', 'drivetrain', 'color', 'origin', 'dimensions'].includes(key)
            ? 100
            : 2500,
          true,
        );
    }
    if ('condition' in body) {
      check(['new', 'used', ''].includes(body.condition));
      fields.condition = body.condition;
    }
    for (const [key, min, max] of [
      ['year', 1950, new Date().getFullYear() + 1],
      ['km', 0, 5000000],
      ['power', 1, 5000],
      ['torque', 1, 20000],
      ['clearance', 1, 2000],
      ['trunk', 1, 10000],
    ]) {
      if (key in body)
        fields[key] = body[key] === '' || body[key] == null ? null : number(body[key], min, max);
    }
    if ('consumption' in body) {
      const value = body.consumption;
      check(
        value === '' ||
          value == null ||
          (['number', 'string'].includes(typeof value) && Number(value) > 0 && Number(value) < 200),
      );
      fields.consumption = value === '' || value == null ? null : Number(value);
    }
    const filter = { _id: oid(req.params.id) };
    if ('paints' in body) {
      check(Array.isArray(body.paints) && body.paints.length <= 16);
      fields.paints = body.paints.map((p) => {
        check(p && typeof p.hex === 'string' && /^#[0-9a-f]{6}$/i.test(p.hex));
        return { name: text(p.name, 50), hex: p.hex, photo: p.photo ? oid(p.photo) : undefined };
      });
      check(
        new Set(fields.paints.map((p) => p.name.toLowerCase())).size === fields.paints.length,
        'Tên màu bị trùng.',
      );
      const photos = fields.paints.map((p) => p.photo).filter(Boolean);
      if (photos.length) filter.gallery = { $all: photos };
    }
    const car = await Product.findOneAndUpdate(filter, fields, { new: true, runValidators: true });
    check(car, 'Xe hoặc ảnh không tồn tại.', 404);
    res.json(car);
  }),
);
// Publish the full sequence atomically. A paint/gallery edit must never reorder a spin.
router.put(
  '/admin/spin/:id',
  wrap(async (req, res) => {
    const product = oid(req.params.id);
    const frames = req.body.frames;
    check(Array.isArray(frames) && (!frames.length || (frames.length >= 8 && frames.length <= 36)),
      'Chọn từ 8 đến 36 ảnh cho một vòng xe.');
    let total = 0;
    const files = frames.map((src) => {
      const file = decodePhoto(src);
      check(file, 'Ảnh 360° không hợp lệ.');
      total += file.bytes.length;
      check(total <= 6000000, 'Tổng dung lượng ảnh vượt quá 6 MB.');
      return { product, ...file };
    });
    await Product.db.transaction(async (session) => {
      const car = await Product.findById(product).select('spinFrames').session(session);
      check(car, 'Không tìm thấy xe.', 404);
      const previous = car.spinFrames || [];
      const images = files.length ? await Image.insertMany(files, { session }) : [];
      car.spinFrames = images.map((image) => image._id);
      await car.save({ session, validateModifiedOnly: true });
      if (previous.length) await Image.deleteMany({ product, _id: { $in: previous } }, { session });
    });
    res.json({ success: true });
  }),
);
router.post(
  '/admin/gallery/:id',
  wrap(async (req, res) => {
    const product = oid(req.params.id);
    const file = decodePhoto(req.body.image);
    check(file, 'Ảnh không hợp lệ.');
    await Product.db.transaction(async (session) => {
      const image = new Image({ product, ...file });
      const car = await Product.findOneAndUpdate(
        { _id: product, 'gallery.11': { $exists: false } },
        { $push: { gallery: image._id } },
        { session },
      );
      check(car, 'Không tìm thấy xe hoặc album đã đủ 12 ảnh.', 409);
      await image.save({ session });
    });
    res.status(201).json({ success: true });
  }),
);
router.delete(
  '/admin/gallery/:id',
  wrap(async (req, res) => {
    await Product.db.transaction(async (session) => {
      const image = await Image.findById(oid(req.params.id)).select('product').session(session);
      check(image, 'Không tìm thấy ảnh.', 404);
      check(await Product.exists({ _id: image.product, gallery: image._id }).session(session),
        'Ảnh không thuộc album.', 404);
      await image.deleteOne({ session });
      await Product.updateOne(
        { _id: image.product, 'paints.photo': image._id },
        { $unset: { 'paints.$[p].photo': 1 } },
        { session, arrayFilters: [{ 'p.photo': image._id }] },
      );
      await Product.updateOne({ _id: image.product }, { $pull: { gallery: image._id } }, { session });
    });
    res.json({ success: true });
  }),
);
router.get(
  '/customer/gallery/:id',
  wrap(async (req, res) => {
    const image = await Image.findById(oid(req.params.id));
    check(image, 'Không tìm thấy ảnh.', 404);
    res.set('Cache-Control', 'public, max-age=86400').type(image.mime).send(image.bytes);
  }),
);
const free = (product) => ({
  product,
  soldAt: null,
  order: null,
  $or: [{ until: null }, { until: { $lte: new Date() } }],
});
router.get(
  '/admin/stock',
  wrap(async (req, res) => res.json(await Unit.find().sort({ _id: -1 }))),
);
router.post(
  '/admin/stock',
  wrap(async (req, res) => {
    const product = oid(req.body.product),
      vin = text(req.body.vin, 17).toUpperCase();
    check(/^[A-HJ-NPR-Z0-9]{17}$/.test(vin), 'VIN phải đủ 17 ký tự, không dùng I, O hoặc Q.');
    const cost = number(req.body.cost, 0);
    await Product.db.transaction(async (session) => {
      check(
        await Product.findByIdAndUpdate(product, { managed: true }, { session }),
        'Xe không tồn tại.',
        404,
      );
      await Unit.create([{ product, vin, cost }], { session });
    });
    res.status(201).json({ vin });
  }),
);
router.patch(
  '/admin/stock/:id',
  wrap(async (req, res) => {
    const unit = await Unit.findById(oid(req.params.id));
    check(unit);
    const sold = await Unit.findOneAndUpdate(
      { _id: unit._id, ...free(unit.product) },
      { soldAt: new Date(), price: number(req.body.price, 1) },
    );
    check(sold, 'Xe không còn trống.', 409);
    res.json({ success: true });
  }),
);
const deposit = () => Number(process.env.HOLD_AMOUNT || 5000000);
router.get(
  '/customer/stock/:id',
  wrap(async (req, res) => {
    const car = await Product.findById(oid(req.params.id));
    check(car, 'Xe không tồn tại.', 404);
    const count = await Unit.countDocuments(free(car._id));
    res.json({
      count,
      amount: deposit(),
      methods: !car.sample && count && car.price >= deposit() ? payments.methods() : [],
    });
  }),
);
const showHold = (h) => ({
  name: h.name,
  amount: h.amount,
  until: h.until,
  method: h.method,
  _id: h._id,
  product: h.product,
  state: h.state === 'waiting' && h.until <= new Date() ? 'expired' : h.state,
});
router.get(
  '/customer/holds',
  verify,
  wrap(async (req, res) =>
    res.json((await Hold.find({ customer: req.customer._id }).sort({ _id: -1 }).limit(100)).map(showHold)),
  ),
);
router.get(
  '/admin/holds',
  wrap(async (req, res) => {
    const rows = await Hold.find()
      .sort({ _id: -1 })
      .limit(200)
      .populate({ path: 'customer', model: 'Customer', select: 'name username phone email' });
    res.json(rows.map((h) => ({ ...h.toObject(), ...showHold(h) })));
  }),
);
router.post(
  '/customer/holds',
  verify,
  wrap(async (req, res) => {
    const product = oid(req.body.product),
      customer = req.customer._id,
      method = req.body.method;
    check(payments.methods().includes(method), 'Phương thức chưa cấu hình.');
    const amount = number(deposit(), 1, 50000000);
    const hold = await Product.db.transaction(async (session) => {
      const car = await Product.findOne({
        _id: product,
        sample: { $ne: true },
        price: { $gte: amount },
      }).session(session);
      check(car, 'Xe này chưa hỗ trợ đặt cọc.', 409);
      const now = new Date(),
        until = new Date(Date.now() + 15 * 60000);
      await require('../models/Models').Customer.updateOne(
        { _id: customer },
        { $inc: { holdCounter: 1 } },
        { session },
      );
      const existing = await Hold.exists({ customer, state: 'waiting', until: { $gt: now } }).session(
        session,
      );
      check(!existing, 'Bạn đang có một lượt giữ xe.', 409);
      const row = new Hold({ product, customer, method, amount, until, name: car.name, state: 'waiting' });
      const unit = await Unit.findOneAndUpdate(free(product), { until, hold: row._id }, { session });
      check(unit, 'Xe đã được giữ.', 409);
      row.unit = unit._id;
      return row.save({ session });
    });
    try {
      const payment = await payments.checkout(hold, req.ip);
      res.status(201).json({ ...showHold(hold), ...payment });
    } catch {
      await release(hold._id);
      check(false, 'Chưa thể kết nối cổng thanh toán. Lượt giữ đã được hủy.', 503);
    }
  }),
);
async function release(_id, customer) {
  return Product.db.transaction(async (session) => {
    const row = await Hold.findOneAndUpdate(
      { _id, state: 'waiting', ...(customer ? { customer } : {}) },
      { state: 'cancelled' },
      { session },
    );
    check(row, 'Không thể hủy lượt này.', 409);
    await Unit.updateOne({ hold: _id }, { $unset: { hold: 1, until: 1 } }, { session });
    await notify(row.customer, 'Đã hủy giữ xe ' + row.name + '.', '/profile', session);
  });
}
router.delete(
  '/customer/holds/:id',
  verify,
  wrap(async (req, res) => {
    await release(oid(req.params.id), req.customer._id);
    res.json({ success: true });
  }),
);
async function confirm(_id, method, amount, providerId) {
  return Product.db.transaction(async (session) => {
    const row = await Hold.findOne({ _id, method }).session(session);
    check(row && row.amount === amount, 'Giao dịch không khớp.', 400);
    if (row.paidAt) return;
    const available = row.state === 'waiting' && row.until > new Date();
    if (method === 'desk') check(available, 'Hết thời gian giữ xe.', 409);
    const unit =
      available &&
      (await Unit.findOneAndUpdate(
        { hold: _id, order: null, soldAt: null },
        { until: new Date('9999-01-01') },
        { session },
      ));
    row.state = unit ? 'paid' : 'review';
    row.paidAt = new Date();
    row.providerId = providerId;
    await row.save({ session });
    await notify(
      row.customer,
      row.name + (unit ? ' đã nhận cọc.' : ' cần đối soát thanh toán muộn.'),
      '/profile',
      session,
    );
  });
}
router.patch(
  '/admin/holds/:id',
  wrap(async (req, res) => {
    const _id = oid(req.params.id);
    const row = await Hold.findById(_id);
    check(row);
    if (req.body.action === 'cancel') await release(_id);
    else if (req.body.action === 'confirm') await confirm(_id, 'desk', row.amount, req.actor);
    else {
      check(req.body.action === 'complete');
      await Product.db.transaction(async (session) => {
        const done = await Hold.findOneAndUpdate({ _id, state: 'paid' }, { state: 'completed' }, { session });
        check(done, 'Chỉ xuất kho sau khi nhận cọc.', 409);
        check(
          await Unit.findOneAndUpdate(
            { hold: _id, soldAt: null },
            { soldAt: new Date(), price: number(req.body.price, done.amount) },
            { session },
          ),
        );
        await notify(row.customer, 'Đã bàn giao ' + row.name, '/profile', session);
      });
    }
    res.json({ success: true });
  }),
);
router.get(
  '/payments/vnpay',
  wrap(async (req, res) => {
    const payment = payments.verifyVN(req.query);
    if (payment) await confirm(...payment);
    res.json({ RspCode: '00', Message: 'OK' });
  }),
);
router.post(
  '/payments/momo',
  wrap(async (req, res) => {
    const payment = payments.verifyMoMo(req.body);
    if (payment) await confirm(...payment);
    res.sendStatus(204);
  }),
);
module.exports = router;
