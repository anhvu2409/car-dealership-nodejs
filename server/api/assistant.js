const express = require('express');
const router = express.Router();
const assistant = require('../utils/showroomAssistant');
const { wrap, check, text } = require('./common');

// Limit public requests before reading the database or spending API tokens.
const clients = new Map();
let windowEnd = 0,
  used = 0,
  inFlight = 0;
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'POST') return next();
  if (!req.is('application/json')) return res.sendStatus(415);
  const now = Date.now();
  if (now >= windowEnd) {
    clients.clear();
    windowEnd = now + 60000;
    used = 0;
  }
  const ip = req.ip,
    hits = clients.get(ip) || 0;
  if (hits >= 12 || used >= 90 || inFlight >= 6) {
    return res
      .set('Retry-After', String(Math.ceil((windowEnd - now) / 1000)))
      .status(429)
      .json({ message: 'Có nhiều yêu cầu. Bạn vui lòng đợi một phút rồi thử lại.' });
  }
  clients.set(ip, hits + 1);
  used++;
  next();
});
router.get('/', (_req, res) => res.json({ mode: assistant.configured() ? 'luna' : 'local' }));
router.post(
  '/',
  express.json({ limit: '5kb' }),
  wrap(async (req, res) => {
    const question = text(req.body?.question, 500);
    const ids = req.body.context || [];
    check(
      Array.isArray(ids) &&
        ids.length <= 3 &&
        ids.every((id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id)),
    );
    inFlight++;
    try {
      res.json(
        await assistant.answer(
          question,
          ids,
          req.body.localOnly === true,
          req.body.lang === 'en' || (req.body.lang == null && req.english),
        ),
      );
    } finally {
      inFlight--;
    }
  }),
);
router.use((err, _req, res, _next) => {
  res.status(err.status === 413 ? 413 : 400).json({ message: 'Tin nhắn không hợp lệ hoặc quá dài.' });
});
module.exports = router;
