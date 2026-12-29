const { Admin, Customer, Order, Product } = require('../models/Models');
const { StaffLog, Note, Content, Voucher, Unit, Post } = require('../models/Market');
const jwt = require('../utils/JwtUtil');
const { wrap, check, text, number, oid, photo } = require('./common');
const router = require('express').Router();
const password = require('../utils/password');
const { Inquiry } = require('./inquiries');
const library = require('./library');

function authorize(req, res, next) {
  if (req.method === 'POST' && /^\/login\/?$/i.test(req.path)) return next();
  jwt.checkToken(req, res, () =>
    wrap(async () => {
      const user = await Admin.findOne({ username: req.decoded.username }).select('role username disabled');
      check(user && !user.disabled, 'Tài khoản không còn hoạt động.', 401);
      req.actor = user.username;
      req.role = user.role;
      res.set('Cache-Control', 'no-store');
      const area = req.path.split('/')[1].toLowerCase();
      const read = req.method === 'GET';
      if (!read || (area === 'customers' && req.path.includes('sendmail')))
        res.once('finish', () => {
          StaffLog.create({
            actor: user.username,
            path: req.path.slice(0, 200),
            method: req.method,
            status: res.statusCode,
          }).catch(() => console.error('Audit unavailable'));
        });
      if (['staff', 'audit'].includes(area)) check(user.role === 'admin', 'Cần quyền quản trị viên.', 403);
      if (user.role === 'moderator') {
        const view = read && ['pending', 'approved', 'rejected'].includes(req.query.status ?? 'pending');
        const moderate = req.method === 'PATCH' && ['approved', 'rejected'].includes(req.body?.status);
        check(
          (area === 'token' && read) || (area === 'posts' && (view || moderate)),
          'Chức năng cần quyền quản lý.',
          403,
        );
      }
      if (user.role === 'sales')
        check(
          ['token', 'summary', 'inquiries', 'notes', 'chat', 'threads', 'appointments'].includes(area) ||
            (read &&
              ['customers', 'orders', 'products', 'categories'].includes(area) &&
              !req.path.toLowerCase().includes('sendmail')),
          'Chức năng cần quyền quản lý.',
          403,
        );
      if (user.role !== 'admin')
        check(
          !(area === 'customers' && (!read || req.path.toLowerCase().includes('sendmail'))),
          'Cần quyền quản trị viên.',
          403,
        );
      next();
    })(req, res, next),
  );
}
router.get(
  '/staff',
  wrap(async (req, res) => res.json(await Admin.find().select('username role disabled'))),
);
router.post(
  '/staff',
  wrap(async (req, res) => {
    const { role, password: pwd } = req.body;
    const username = text(req.body.username, 48);
    check(
      /^[\w.-]{3,48}$/.test(username) &&
        ['manager', 'sales', 'moderator'].includes(role) &&
        typeof pwd === 'string' &&
        pwd.length >= 10 &&
        Buffer.byteLength(pwd) <= 72,
    );
    await Admin.create({ username, role, password: await password.hash(pwd) });
    res.status(201).json({ username, role });
  }),
);
router.patch(
  '/staff/:id',
  wrap(async (req, res) => {
    const { role, disabled } = req.body;
    check(['manager', 'sales', 'moderator'].includes(role) && typeof disabled === 'boolean');
    const r = await Admin.updateOne(
      { _id: oid(req.params.id), role: { $in: ['sales', 'manager', 'moderator'] } },
      { role, disabled },
    );
    check(r.matchedCount, 'Không thể thay đổi quản trị viên.', 403);
    res.json({ success: true });
  }),
);
router.get(
  '/audit',
  wrap(async (req, res) => res.json(await StaffLog.find().sort({ _id: -1 }).limit(150))),
);
router.get(
  '/notes',
  wrap(async (req, res) =>
    res.json(
      await Note.find(req.query.customer ? { customer: oid(req.query.customer) } : {})
        .sort({ _id: -1 })
        .limit(200),
    ),
  ),
);
router.post(
  '/notes',
  wrap(async (req, res) => {
    const customer = oid(req.body.customer);
    check(await Customer.exists({ _id: customer }));
    const due = text(req.body.due, 10, true);
    check(!due || /^\d{4}-\d{2}-\d{2}$/.test(due));
    res
      .status(201)
      .json(
        await Note.create({ customer, actor: req.actor, text: text(req.body.text, 1000), due, done: false }),
      );
  }),
);
router.patch(
  '/notes/:id',
  wrap(async (req, res) => {
    check(typeof req.body.done === 'boolean');
    res.json(await Note.findByIdAndUpdate(oid(req.params.id), { done: req.body.done }, { new: true }));
  }),
);
router.get(
  '/appointments',
  wrap(async (req, res) => {
    const month = text(req.query.month, 7);
    check(/^\d{4}-\d{2}$/.test(month));
    res.json(
      await Inquiry.find({ type: { $in: ['drive', 'service'] }, preferredDate: { $regex: '^' + month } }).sort({
        preferredDate: 1,
        slot: 1,
      }),
    );
  }),
);
router.get(
  '/summary',
  wrap(async (req, res) => {
    const days = number(req.query.days || 30, 1, 366);
    const start =
      Math.floor((Date.now() + 25200000) / 86400000) * 86400000 - 25200000 - (days - 1) * 86400000;
    const [orders, customers, leads, direct] = await Promise.all([
      Order.find({ cdate: { $gte: start } })
        .select('status total cdate')
        .lean(),
      Customer.countDocuments({ active: 1 }),
      Inquiry.countDocuments({ createdAt: { $gte: new Date(start) } }),
      Unit.find({ soldAt: { $gte: new Date(start) }, order: null })
        .select('price soldAt')
        .lean(),
    ]);
    const [brands, stock, queue, pending, upcoming, fees] = await Promise.all([
      Product.aggregate([
        { $group: { _id: '$brand', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Unit.countDocuments({
        soldAt: null,
        order: null,
        $or: [{ until: null }, { until: { $lte: new Date() } }],
      }),
      Inquiry.countDocuments({ status: 'new' }),
      Order.countDocuments({ status: 'Pending' }),
      Inquiry.find({
        type: { $in: ['drive', 'service'] },
        status: { $ne: 'closed' },
        preferredDate: { $gte: new Date(Date.now() + 25200000).toISOString().slice(0, 10) },
      })
        .select('type preferredDate slot branch target.name status')
        .sort({ preferredDate: 1, slot: 1 })
        .limit(5)
        .lean(),
      req.role === 'sales'
        ? null
        : Post.aggregate([
            {
              $match: {
                kind: 'listing',
                $or: [{ status: 'reported' }, { status: 'sold', feePaidAt: { $gte: new Date(start) } }],
              },
            },
            { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$feeAmount' } } },
          ]),
    ]);
    const breakdown = { Pending: 0, Approved: 0, Delivered: 0, Shipped: 0, Cancelled: 0, Rejected: 0 };
    const daily = Array.from({ length: days }, (_, i) => ({
      date: new Date(start + i * 86400000 + 25200000).toISOString().slice(0, 10),
      orders: 0,
      revenue: 0,
    }));
    for (const o of orders) {
      const day = daily[Math.floor((o.cdate - start) / 86400000)];
      if (!day) continue;
      day.orders++;
      if (Object.hasOwn(breakdown, o.status)) breakdown[o.status]++;
      if (o.status === 'Delivered') day.revenue += o.total;
    }
    for (const r of direct) {
      const day = daily[Math.floor((r.soldAt - start) / 86400000)];
      if (day) day.revenue += r.price;
    }
    res.json({
      role: req.role,
      brands,
      marketFees: fees
        ? Object.fromEntries(fees.map((r) => [r._id, { count: r.count, total: r.total }]))
        : undefined,
      stock,
      queue,
      pending,
      upcoming,
      breakdown,
      daily,
      customers,
      leads,
      orders: orders.length,
      revenue: daily.reduce((sum, d) => sum + d.revenue, 0),
    });
  }),
);
router.get(
  '/report',
  wrap(async (req, res) => {
    const Excel = require('exceljs');
    const workbook = new Excel.Workbook();
    const days = req.query.days && number(req.query.days, 1, 366);
    const filter = days
      ? {
          cdate: {
            $gte:
              Math.floor((Date.now() + 25200000) / 86400000) * 86400000 - 25200000 - (days - 1) * 86400000,
          },
        }
      : {};
    const sheet = workbook.addWorksheet(req.english ? 'Orders' : 'Đơn hàng');
    sheet.columns = (
      req.english
        ? ['Order ID', 'Date', 'Customer', 'Status', 'Discount', 'Total']
        : ['Mã đơn', 'Ngày đặt', 'Tên khách', 'Trạng thái', 'Giảm giá', 'Tổng tiền']
    ).map((header) => ({ header, width: 28 }));
    for await (const o of Order.find(filter).sort({ cdate: -1 }).cursor()) {
      sheet.addRow([
        String(o._id),
        new Date(o.cdate).toLocaleString(req.english ? 'en-GB' : 'vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
        o.customer.name,
        o.status,
        o.discount || 0,
        o.total,
      ]);
    }
    sheet.getRow(1).font = { bold: true };
    res.attachment('TPV.xlsx').send(Buffer.from(await workbook.xlsx.writeBuffer()));
  }),
);
router.get(
  '/content',
  wrap(async (req, res) => res.json(await library.list())),
);
router.post(
  '/content',
  wrap(async (req, res) => {
    const { kind } = req.body;
    check(['banner', 'brand', ...library.kinds, 'contact', 'branch', 'fees'].includes(kind));
    const link = text(req.body.link, 300, true);
    check(!link || /^https:\/\/[^\s]+$/i.test(link) || /^\/[a-z][a-z0-9/?=&%-]*$/i.test(link));
    const title = text(req.body.title, 120),
      body = text(req.body.body, kind === 'news' ? 20000 : 3000, !library.kinds.includes(kind) || !!link);
    if (kind === 'fees') {
      const fees = body.split(',').map((x) => Number(x.trim()));
      check(
        fees.length === 2 && fees[0] >= 0 && fees[0] <= 100 && Number.isSafeInteger(fees[1]) && fees[1] >= 0,
        'Nhập tỷ lệ phần trăm và phí cố định, cách nhau bằng dấu phẩy.',
      );
    }
    if (kind === 'branch') check(!title.includes('|'));
    const priced = kind === 'part' || kind === 'service';
    if (priced) check(req.body.price != null && req.body.price !== '', 'Vui lòng nhập giá bán bằng đồng.');
    const image = photo(req.body.image);
    const data = {
      kind,
      title,
      topic: text(req.body.topic, 60, true),
      topicEn: text(req.body.topicEn, 60, true),
      titleEn: text(req.body.titleEn, 120, true),
      bodyEn: text(req.body.bodyEn, kind === 'news' ? 20000 : 3000, true),
      sku: kind === 'part' ? text(req.body.sku, 60, true) : '',
      price: priced
        ? number(req.body.price, 1, 1000000000000) : null,
      body,
      link,
      image,
      visible: !(kind === 'news' && req.body.publicationState === 'draft'),
      country: text(req.body.country, 80, true),
      models: text(req.body.models, 350, true),
    };
    if (req.body.id) {
      if (!image) delete data.image;
      return res.json(await library.update(req.body.id, data));
    }
    res.status(201).json(await Content.create(data));
  }),
);
router.patch(
  '/content/:id',
  wrap(async (req, res) => {
    check(typeof req.body.visible === 'boolean');
    res.json(
      await library.update(req.params.id, { visible: req.body.visible }),
    );
  }),
);
router.get(
  '/vouchers',
  wrap(async (req, res) => res.json(await Voucher.find().sort({ _id: -1 }))),
);
router.post(
  '/vouchers',
  wrap(async (req, res) => {
    const code = text(req.body.code, 30).toUpperCase(),
      expires = new Date(req.body.expires + 'T23:59:59+07:00');
    check(/^[A-Z0-9-]+$/.test(code) && expires > Date.now());
    res
      .status(201)
      .json(await Voucher.create({ code, discount: number(req.body.discount, 1), expires, active: true }));
  }),
);
router.patch(
  '/vouchers/:id',
  wrap(async (req, res) => {
    check(typeof req.body.active === 'boolean');
    res.json(await Voucher.findByIdAndUpdate(oid(req.params.id), { active: req.body.active }, { new: true }));
  }),
);
module.exports = { router, authorize };
