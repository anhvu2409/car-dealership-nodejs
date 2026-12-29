const router = require('express').Router();
const { Customer, Product } = require('../models/Models');
const { Message, Post, notify, Content } = require('../models/Market');
const verify = require('../utils/verifyCustomer');
const { wrap, check, text, number, oid, photo } = require('./common');
router.get(
  '/customer/site',
  wrap(async (req, res) => {
    const content = await Content.find({ visible: true }).sort({ _id: -1 }).lean();
    const reviews = await Post.find({ kind: 'review', status: 'approved' })
      .select('rating body author product')
      .sort({ _id: -1 })
      .limit(3);
    res.json({ content, reviews, google: process.env.GOOGLE_CLIENT_ID || '' });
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
    res.json(await Post.find(filter).select('-customer').sort({ _id: -1 }).limit(30));
  }),
);
router.get(
  '/customer/my-posts',
  verify,
  wrap(async (req, res) =>
    res.json(await Post.find({ customer: req.customer._id }).sort({ _id: -1 }).limit(30)),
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
      data.price = number(req.body.price, 1);
    }
    res.status(201).json(await Post.create(data));
  }),
);
router.delete(
  '/customer/posts/:id',
  verify,
  wrap(async (req, res) => {
    check(
      await Post.findOneAndDelete({ _id: oid(req.params.id), customer: req.customer._id }),
      'Không tìm thấy bài.',
      404,
    );
    res.json({ success: true });
  }),
);
router.get(
  '/admin/posts',
  wrap(async (req, res) =>
    res.json(
      await Post.find({ status: req.query.status === 'approved' ? 'approved' : 'pending' })
        .sort({ _id: -1 })
        .limit(50),
    ),
  ),
);
router.patch(
  '/admin/posts/:id',
  wrap(async (req, res) => {
    const { status } = req.body;
    check(['approved', 'rejected'].includes(status));
    const row = await Post.findByIdAndUpdate(oid(req.params.id), { status });
    check(row, 'Bài đã được gỡ.', 404);
    await notify(
      row.customer,
      (row.kind === 'listing' ? 'Tin bán xe' : 'Đánh giá') +
        (status === 'approved' ? ' đã được duyệt.' : ' chưa được duyệt.'),
      '/market',
    );
    res.json({ status });
  }),
);
module.exports = router;
