const router = require('express').Router();
const crypto = require('node:crypto');
const { OAuth2Client } = require('google-auth-library');
const { Customer, Product } = require('../models/Models');
const { Activity, Notice, Reset } = require('../models/Market');
const { wrap, text, check, photo, oid } = require('./common');
const verify = require('../utils/verifyCustomer');
const jwt = require('../utils/JwtUtil');
const mail = require('../utils/EmailUtil');
const password = require('../utils/password');
const google = new OAuth2Client();
const digest = (id, code) =>
  crypto
    .createHmac('sha256', require('../utils/MyConstants').JWT_SECRET)
    .update(id + ':' + code)
    .digest('hex');
const validPassword = (value) =>
  typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72;
router.patch(
  '/profile',
  verify,
  wrap(async (req, res) => {
    const { name, address, phone, avatar } = req.body;
    const fields = { name: text(name, 100), address: text(address, 250, true), phone: text(phone, 24, true) };
    check(
      !fields.phone || /^(0|\+84)[1-9]\d{8,9}$/.test(fields.phone.replace(/[ .-]/g, '')),
      'Kiểm tra số điện thoại.',
    );
    if (avatar !== undefined) fields.avatar = photo(avatar);
    res.json(
      await Customer.findByIdAndUpdate(req.customer._id, fields, { new: true }).select(
        'name username email phone address avatar active',
      ),
    );
  }),
);
router.post(
  '/forgot',
  wrap(async (req, res) => {
    const email = text(req.body.email, 254).toLowerCase();
    check(mail.isConfigured(), 'Email chưa được cấu hình.', 503);
    const customer = await Customer.findOne({ email, active: 1 });
    const reply = () =>
      res.json({
        message:
          'Nếu email thuộc tài khoản đang hoạt động, hãy kiểm tra hộp thư và thư rác. Mã có hiệu lực 10 phút.',
      });
    if (!customer) return reply();
    const code = String(crypto.randomInt(100000, 1000000));
    const _id = customer._id;
    const fields = { digest: digest(_id, code), expires: new Date(Date.now() + 600000), attempts: 0 };
    try {
      await Reset.updateOne(
        { _id, expires: { $lte: new Date(Date.now() + 540000) } },
        { $set: fields },
        { upsert: true },
      );
    } catch (err) {
      if (err.code === 11000) return reply();
      throw err;
    }
    const sent = await mail.sendReset(email, code).catch(() => false);
    if (!sent) {
      await Reset.deleteOne({ _id, digest: fields.digest });
      check(false, 'Gửi mã thất bại. Vui lòng thử lại sau.', 503);
    }
    reply();
  }),
);
router.post(
  '/reset',
  wrap(async (req, res) => {
    const { code, password: newPassword } = req.body;
    check(validPassword(newPassword), 'Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte.');
    const invalid = 'Mã không đúng hoặc đã hết hạn.';
    const user = await Customer.findOne({ email: text(req.body.email, 254).toLowerCase(), active: 1 });
    check(user && typeof code === 'string' && /^\d{6}$/.test(code), invalid);
    const _id = user._id;
    const row = await Reset.findOneAndUpdate(
      { _id, attempts: { $lt: 5 }, expires: { $gt: new Date() } },
      { $inc: { attempts: 1 } },
    );
    check(row && row.digest === digest(_id, code), invalid);
    const hash = await password.hash(newPassword);
    await Customer.db.transaction(async (session) => {
      const used = await Reset.deleteOne(
        { _id, digest: row.digest, expires: { $gt: new Date() } },
        { session },
      );
      check(used.deletedCount, invalid);
      await Customer.updateOne(
        { _id },
        { $set: { password: hash }, $inc: { sessionVersion: 1 } },
        { session },
      );
    });
    res.json({ message: 'Đã đổi mật khẩu. Bạn có thể đăng nhập lại.' });
  }),
);
router.post(
  '/google',
  wrap(async (req, res) => {
    const audience = process.env.GOOGLE_CLIENT_ID;
    check(audience, 'Chưa cấu hình Google.', 503);
    const ticket = await google
      .verifyIdToken({ idToken: text(req.body.credential, 8192), audience })
      .catch(() => null);
    const p = ticket?.getPayload();
    check(p?.email_verified && p.sub && p.email, 'Google chưa xác minh được tài khoản.', 401);
    let user = await Customer.findOne({ googleId: p.sub });
    if (!user) {
      const email = p.email.toLowerCase();
      check(
        !(await Customer.exists({ email })),
        'Email đã đăng ký. Hãy đăng nhập bằng mật khẩu của tài khoản hiện có.',
        409,
      );
      user = await Customer.create({
        username: 'g_' + crypto.randomBytes(9).toString('hex'),
        email,
        googleId: p.sub,
        password: await password.hash(crypto.randomBytes(32).toString('hex')),
        name: p.name || email,
        active: 1,
      });
    }
    check(user.active === 1, 'Tài khoản đã bị khóa.', 403);
    const { _id, name, username, email, phone, active } = user;
    res.json({
      token: jwt.genToken(username, 'customer', user.sessionVersion),
      customer: { _id, name, username, email, phone, active },
    });
  }),
);
router.get(
  '/activity',
  verify,
  wrap(async (req, res) => {
    const _id = req.customer._id;
    const activity = await Activity.findById(_id).lean();
    const notices = await Notice.find({ customer: _id }).sort({ _id: -1 }).limit(50);
    res.json({ recent: activity?.recent || [], watch: activity?.watch || [], notices });
  }),
);
router.patch(
  '/activity',
  verify,
  wrap(async (req, res) => {
    const _id = req.customer._id;
    const { action, product } = req.body;
    if (action === 'read') await Notice.updateMany({ customer: _id, read: false }, { read: true });
    else if (action === 'clear') await Activity.updateOne({ _id }, { recent: [] });
    else {
      const id = oid(product);
      check(['view', 'watch', 'unwatch'].includes(action) && (await Product.exists({ _id: id })));
      const update =
        action === 'view'
          ? [
              {
                $set: {
                  recent: {
                    $slice: [
                      {
                        $concatArrays: [
                          [id],
                          { $filter: { input: { $ifNull: ['$recent', []] }, cond: { $ne: ['$$this', id] } } },
                        ],
                      },
                      20,
                    ],
                  },
                },
              },
            ]
          : action === 'watch'
            ? { $addToSet: { watch: id } }
            : { $pull: { watch: id } };
      await Activity.updateOne({ _id }, update, { upsert: true });
    }
    res.json({ success: true });
  }),
);
module.exports = router;
