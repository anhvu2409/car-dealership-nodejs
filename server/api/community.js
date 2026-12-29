const router = require('express').Router();
const { Customer, Product } = require('../models/Models');
const { Message, Post, notify, Content } = require('../models/Market');
const verify = require('../utils/verifyCustomer');
const library = require('./library');
const { wrap, check, text, number, oid, photo } = require('./common');
router.get(
  '/customer/library/:kind',
  wrap(async (req, res) => {
    const { kind } = req.params;
    check(library.kinds.includes(kind), 'Không tìm thấy chuyên mục.', 404);
    const rows = await library.list(kind);
    res.json(rows.filter((entry) => entry.visible).map((entry) => ({
      ...entry,
      image: entry.image ? '/api/customer/library/' + kind + '/' + entry._id + '/image' : '',
    })));
  }),
);
router.get(
  '/customer/library/:kind/:id',
  wrap(async (req, res) => res.json(await library.get(req.params.kind, req.params.id))),
);
router.get(
  '/customer/library/:kind/:id/image',
  wrap(async (req, res) => {
    const { image } = await library.get(req.params.kind, req.params.id);
    check(image, 'Không tìm thấy ảnh.', 404);
    const [header, encoded] = image.split(',');
    res.type(header.slice(5).split(';')[0]).send(Buffer.from(encoded, 'base64'));
  }),
);
router.get(
  '/customer/site',
  wrap(async (req, res) => {
    const content = await Content.find({ visible: true, kind: { $nin: library.kinds } }).sort({ _id: -1 }).lean();
    const reviewFilter = { kind: 'review', status: 'approved', rating: { $gte: 1, $lte: 5 } };
    const reviews = await Post.find(reviewFilter)
      .select('rating body author product')
      .sort({ _id: -1 })
      .limit(12);
    const [stats] = await Post.aggregate([
      { $match: reviewFilter },
      { $group: { _id: null, count: { $sum: 1 }, average: { $avg: '$rating' } } },
    ]);
    res.set('Cache-Control', 'no-store');
    res.json({
      content,
      reviews,
      reviewStats: { count: stats?.count || 0, average: stats?.average ?? null },
      google: process.env.GOOGLE_CLIENT_ID || '',
    });
  }),
);
router.get(
  '/admin/threads',
  wrap(async (req, res) => {
    res.json(
      await Message.aggregate([
        { $sort: { createdAt: -1 } },
        { $group: { _id: '$customer', last: { $first: '$$ROOT' } } },
        { $sort: { 'last.createdAt': -1 } },
        { $limit: 100 },
      ]),
    );
  }),
);
for (const staff of [true, false]) {
  const url = staff ? '/admin/chat/:id' : '/customer/chat';
  const guard = staff ? (_req, _res, next) => next() : verify;
  const who = (req) => (staff ? oid(req.params.id) : req.customer._id);
  router.get(
    url,
    guard,
    wrap(async (req, res) => {
      res.json(
        (
          await Message.find({ customer: who(req) })
            .sort({ _id: -1 })
            .limit(100)
        ).reverse(),
      );
    }),
  );
  router.post(
    url,
    guard,
    wrap(async (req, res) => {
      const customer = who(req);
      const user = staff ? await Customer.findById(customer) : req.customer;
      check(user);
      const message = await Message.create({
        customer,
        name: user.name || user.username,
        staff: req.actor,
        text: text(req.body.text, 1000),
      });
      if (staff) await notify(customer, 'Bạn có tin nhắn mới từ TPV Auto.', '/chat');
      res.status(201).json(message);
    }),
  );
}
router.get(
  '/customer/posts',
  wrap(async (req, res) => {
    const filter = { kind: req.query.product ? 'review' : 'listing', status: 'approved' };
    if (req.query.product) filter.product = oid(req.query.product);
    const page = number(req.query.page || 1, 1, 100000);
    if (!req.query.product) {
      if (req.query.q) {
        const query = text(req.query.q, 80);
        const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = ['title', 'location'].map((field) => ({ [field]: new RegExp(escaped, 'i') }));
      }
      if (req.query.max) filter.price = { $lte: number(req.query.max, 1, 1000000000000) };
    }
    res.set('Cache-Control', 'no-store');
    const pageSize = req.query.product ? 30 : 12;
    res.json(
      await Post.find(filter)
        .select('kind status product title body phone photo rating price author year km location createdAt')
        .sort({ _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize + (req.query.product ? 0 : 1)),
    );
  }),
);
router.get(
  '/customer/my-posts',
  verify,
  wrap(async (req, res) =>
    res.json(
      await Post.find({ customer: req.customer._id })
        .select('-photo -moderatedBy -feePaidBy')
        .sort({ updatedAt: -1, _id: -1 })
        .skip((number(req.query.page || 1, 1, 100000) - 1) * 20)
        .limit(21),
    ),
  ),
);
router.post(
  '/customer/posts',
  verify,
  wrap(async (req, res) => {
    const data = {
      customer: req.customer._id,
      kind: req.body.kind,
      status: 'pending',
      author: req.customer.name || req.customer.username,
      body: text(req.body.body, 1500),
      photo: photo(req.body.photo),
    };
    if (data.kind === 'review') {
      data.product = oid(req.body.product);
      check(await Product.exists({ _id: data.product }));
      data.rating = number(req.body.rating, 1, 5);
      check(
        !(await Post.exists({
          customer: data.customer,
          product: data.product,
          status: { $in: ['pending', 'approved'] },
        })),
        'Bạn đã đánh giá xe này.',
        409,
      );
    } else {
      check(data.kind === 'listing');
      data.phone = text(req.body.phone, 16);
      check(/^(0|\+84)\d{9,10}$/.test(data.phone), 'Kiểm tra số điện thoại.');
      data.title = text(req.body.title, 120);
      data.price = number(req.body.price, 1, 1000000000000);
      data.year = number(req.body.year, 1950, new Date().getFullYear() + 1);
      data.km = number(req.body.km, 0, 5000000);
      data.location = text(req.body.location, 80);
      check(req.body.acceptFee === true, 'Vui lòng xác nhận phí sàn 2%.');
      data.feePercent = 2;
      data.feeAcceptedAt = new Date();
    }
    res.status(201).json(await Post.create(data));
  }),
);
router.delete(
  '/customer/posts/:id',
  verify,
  wrap(async (req, res) => {
    check(
      await Post.findOneAndDelete({
        _id: oid(req.params.id),
        customer: req.customer._id,
        status: { $in: ['pending', 'approved', 'rejected'] },
      }),
      'Không tìm thấy bài.',
      404,
    );
    res.json({ success: true });
  }),
);
// The public asking price is not a sale. Only the owner may report the final price.
router.post(
  '/customer/posts/:id/sale',
  verify,
  wrap(async (req, res) => {
    const salePrice = number(req.body.salePrice, 1, 1000000000000);
    check(req.body.acceptFee === true, 'Vui lòng xác nhận phí sàn 2%.');
    const feeAmount = Math.round(salePrice / 50);
    const row = await Post.findOneAndUpdate(
      {
        _id: oid(req.params.id),
        customer: req.customer._id,
        kind: 'listing',
        status: { $in: ['approved', 'revision'] },
      },
      {
        $set: {
          status: 'reported',
          salePrice,
          feePercent: 2,
          feeAmount,
          sellerNet: salePrice - feeAmount,
          reportedAt: new Date(),
          feeAcceptedAt: new Date(),
        },
      },
      { new: true },
    );
    check(row, 'Không thể báo bán tin này.', 409);
    res.json(row);
  }),
);

router.get(
  '/admin/posts',
  wrap(async (req, res) => {
    const status = req.query.status || 'pending';
    check(['approved', 'pending', 'reported', 'sold', 'rejected', 'revision'].includes(status));
    const page = number(req.query.page || 1, 1, 100000);
    res.json(
      await Post.find({ status })
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * 30)
        .limit(31),
    );
  }),
);

router.patch(
  '/admin/posts/:id',
  wrap(async (req, res) => {
    const { status } = req.body;
    const from = {
      approved: ['pending'],
      rejected: ['pending', 'approved'],
      revision: ['reported'],
      sold: ['reported'],
    };
    check(typeof status === 'string' && Object.hasOwn(from, status));
    const settlement = ['sold', 'revision'].includes(status);
    const filter = { _id: oid(req.params.id), status: { $in: from[status] } };
    const changes = { status, moderatedBy: req.actor, moderatedAt: new Date() };
    if (settlement) {
      filter.kind = 'listing';
      filter.salePrice = number(req.body.salePrice, 1, 1000000000000);
      if (status === 'sold') {
        check(req.body.feeReceived === true);
        changes.feePaidAt = new Date();
        changes.feePaidBy = req.actor;
      }
    }
    await Post.db.transaction(async (session) => {
      const row = await Post.findOneAndUpdate(filter, { $set: changes }, { new: true, session });
      check(row, 'Trạng thái bài đã thay đổi. Hãy tải lại.', 409);
      const msg = {
        approved: 'đã được duyệt.',
        rejected: 'chưa được duyệt hoặc đã bị ẩn.',
        revision: 'cần bạn kiểm tra và báo lại giá bán.',
        sold: 'đã bán. TPV đã xác nhận thu phí sàn.',
      };
      await notify(
        row.customer,
        (row.kind === 'listing' ? 'Tin bán xe ' + row.title : 'Đánh giá') + ' ' + msg[status],
        '/market?mine=1',
        session,
      );
    });
    res.json({ status });
  }),
);
module.exports = router;
