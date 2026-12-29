const express = require('express');
const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');
const JwtUtil = require('../utils/JwtUtil');
const verifyCustomer = require('../utils/verifyCustomer');
const { Product } = require('../models/Models');

const { Content, notify } = require('../models/Market');
const { wrap, check } = require('./common');
const library = require('./library');
const slots = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
async function schedule(date, branch, type) {
  check(typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date));
  const configured = await Content.distinct('title', { kind: 'branch', visible: true });
  const branches = configured.length ? configured : ['TPV Auto'];
  const selected = branch || branches[0];
  check(branches.includes(selected), 'Hãy chọn lại chi nhánh.');
  const booked = await Inquiry.distinct('slot', {
    type: type === 'service' ? 'service' : 'drive',
    branch: selected,
    preferredDate: date,
    slotKey: { $exists: true },
  });
  return {
    branches,
    branch: selected,
    slots: slots.filter(
      (time) => !booked.includes(time) && Date.parse(date + 'T' + time + ':00+07:00') > Date.now(),
    ),
  };
}
const types = ['sell', 'exchange', 'drive', 'consult', 'buy', 'part', 'service'];
const statuses = ['new', 'contacted', 'scheduled', 'closed'];
const schema = new mongoose.Schema(
  {
    type: { type: String, enum: types, required: true },
    status: { type: String, enum: statuses, default: 'new' },
    reference: { type: String, unique: true, default: randomUUID },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    vehicle: String,
    quantity: Number,
    year: Number,
    km: Number,
    target: { id: mongoose.Schema.Types.ObjectId, name: String, price: Number, sku: String },
    branch: String,
    slot: String,
    slotKey: { type: String, sparse: true, unique: true },
    preferredDate: String,
    note: String,
  },
  { timestamps: true, versionKey: false },
);
schema.index({ createdAt: -1 });
schema.index({ customerId: 1, createdAt: -1 });
schema.index({ status: 1, createdAt: -1 });
const Inquiry = mongoose.model('Inquiry', schema);

const clean = (value, max) => (typeof value === 'string' && value.trim().length <= max ? value.trim() : '');
function validate(body) {
  const { type, preferredDate, year, km, targetId } = body;
  const name = clean(body.name, 80);
  const phone = clean(body.phone, 24).replace(/[ .-]/g, '');
  const note = clean(body.note, 500);
  if (!types.includes(type) || !name || !/^(0|\+84)[1-9]\d{8,9}$/.test(phone) || (body.note && !note))
    return null;
  const request = { type, name, phone, note };
  if (type === 'sell' || type === 'exchange') {
    const vehicle = clean(body.vehicle, 120);
    if (
      !vehicle ||
      !Number.isInteger(year) ||
      year < 1950 ||
      year > new Date().getFullYear() + 1 ||
      !Number.isInteger(km) ||
      km < 0 ||
      km > 5000000
    )
      return null;
    Object.assign(request, { vehicle, year, km });
  }
  if (type === 'part' || type === 'service') {
    const vehicle = clean(body.vehicle, 120);
    if (!vehicle || !mongoose.isObjectIdOrHexString(targetId)) return null;
    request.vehicle = vehicle;
    if (type === 'part') {
      if (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 99) return null;
      request.quantity = body.quantity;
    } else if (!clean(body.slot, 5) || !clean(body.branch, 120)) return null;
  }
  if (type === 'drive' || type === 'service') {
    const date = new Date(preferredDate);
    const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== preferredDate || preferredDate < today)
      return null;
    request.preferredDate = preferredDate;
  }
  if (
    (targetId || type === 'buy' || type === 'drive' || type === 'exchange') &&
    !mongoose.isObjectIdOrHexString(targetId)
  )
    return null;
  return request;
}

const router = express.Router();
router.get(
  '/customer/slots',
  wrap(async (req, res) => res.json(await schedule(req.query.date, req.query.branch, req.query.type))),
);
const optionalLogin = (req, res, next) =>
  req.headers.authorization ? verifyCustomer(req, res, next) : next();
const gateSchema = new mongoose.Schema(
  {
    _id: String,
    until: { type: Date, expires: 0 },
  },
  { versionKey: false },
);
const Gate = mongoose.model('InquiryGate', gateSchema, 'inquiry_limits');

router.get('/customer/inquiries', verifyCustomer, async (req, res) => {
  try {
    const items = await Inquiry.find({ customerId: req.customer._id })
      .select('type status reference target vehicle quantity preferredDate slot branch createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json(items);
  } catch {
    res.sendStatus(503);
  }
});
router.post('/customer/inquiries', optionalLogin, async (req, res) => {
  const data = validate(req.body || {});
  if (!data)
    return res.status(400).json({ message: 'Kiểm tra thông tin xe, ngày hẹn và số điện thoại Việt Nam.' });
  if (req.customer) data.customerId = req.customer._id;
  try {
    if (data.type === 'service' || (data.type === 'drive' && (req.body.slot || req.body.branch))) {
      const options = await schedule(data.preferredDate, req.body.branch, data.type);
      if (!options.slots.includes(req.body.slot))
        return res.status(409).json({ message: 'Khung giờ không còn trống.' });
      data.branch = options.branch;
      data.slot = req.body.slot;
      const key = [data.preferredDate, data.branch, data.slot].join('|');
      data.slotKey = data.type === 'service' ? 'service|' + key : key;
    }
    if (data.type === 'part' || data.type === 'service') {
      const entry = await library.get(data.type, req.body.targetId);
      if (!entry.price || (req.body.expectedPrice != null && req.body.expectedPrice !== entry.price))
        return res.status(409).json({ message: 'Giá đã thay đổi. Vui lòng tải lại trang để xem giá mới.' });
      data.target = { id: entry._id, name: entry.title, price: entry.price, sku: entry.sku };
    } else if (req.body.targetId) {
      const car = await Product.findById(req.body.targetId).select('name price').lean();
      if (!car) {
        return res.status(404).json({ message: 'Xe không còn trong kho. Vui lòng chọn xe khác.' });
      }
      data.target = { id: car._id, name: car.name };
      if (data.type === 'buy') data.target.price = car.price;
    }
    const key = data.type + ':' + data.phone.replace(/^\+84/, '0');
    const reference = await mongoose.connection.transaction(async (session) => {
      const now = new Date();
      await Gate.updateOne(
        { _id: key, until: { $lte: now } },
        { $set: { until: new Date(now.getTime() + 60000) } },
        { session, upsert: true },
      );
      const [record] = await Inquiry.create([data], { session });
      return record.reference;
    });
    res.status(201).json({ reference });
  } catch (err) {
    if (err.publicStatus) return res.status(err.publicStatus).json({ message: err.message });
    if (err.code === 11000 && err.keyPattern?.slotKey)
      return res.status(409).json({ message: 'Khung giờ vừa có khách đặt.' });
    if (err.code === 11000)
      return res.status(429).json({ message: 'Bạn vừa gửi yêu cầu này. Vui lòng đợi một phút.' });
    res.status(503).json({ message: 'Chưa thể lưu yêu cầu. Vui lòng thử lại.' });
  }
});
router.get('/admin/inquiries', JwtUtil.checkToken, async (req, res) => {
  const page = Number(req.query.page || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000) return res.sendStatus(400);
  const filter = statuses.includes(req.query.status) ? { status: req.query.status } : {};
  if (types.includes(req.query.type)) filter.type = req.query.type;
  try {
    const [items, total] = await Promise.all([
      Inquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * 20)
        .limit(20)
        .lean(),
      Inquiry.countDocuments(filter),
    ]);
    res.set('Cache-Control', 'no-store').json({ items, total });
  } catch {
    res.sendStatus(503);
  }
});
router.patch('/admin/inquiries/:id', JwtUtil.checkToken, async (req, res) => {
  if (!statuses.includes(req.body.status) || !mongoose.isObjectIdOrHexString(req.params.id))
    return res.sendStatus(400);
  try {
    const status = req.body.status;
    const change = status === 'closed' ? { $set: { status }, $unset: { slotKey: 1 } } : { $set: { status } };
    const row = await Inquiry.findOneAndUpdate({ _id: req.params.id, status: { $ne: 'closed' } }, change);
    if (!row) return res.status(409).json({ message: 'Yêu cầu đã đóng.' });
    const labels = { new: 'tiếp nhận', contacted: 'liên hệ', scheduled: 'lên lịch', closed: 'đóng' };
    await notify(
      row.customerId,
      'Yêu cầu ' + row.reference.slice(0, 8) + ' đã được ' + labels[status] + '.',
      '/requests',
    );
    res.json({ success: true });
  } catch {
    res.sendStatus(503);
  }
});
module.exports = { router, validate, Inquiry };
