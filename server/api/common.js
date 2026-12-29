const mongoose = require('mongoose');
const { decodePhoto } = require('../utils/vehicle');
function check(ok, message = 'Kiểm tra lại thông tin đã nhập.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { publicStatus: status });
}
const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res, next);
  } catch (e) {
    if (e.publicStatus) return res.status(e.publicStatus).json({ message: e.message });
    if (e.code === 11000) return res.status(409).json({ message: 'Dữ liệu đã tồn tại hoặc vừa được xử lý.' });
    if (e.name === 'CastError' || e.name === 'ValidationError') return res.sendStatus(400);
    console.error('Showroom API', req.method, req.path, e.name, e.code);
    res.status(503).json({ message: 'Chưa thể xử lý. Hãy thử lại sau.' });
  }
};
function text(value, max, optional = false) {
  if (optional && (value == null || value === '')) return '';
  check(typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max);
  return value.trim();
}
function number(value, min, max = Number.MAX_SAFE_INTEGER) {
  check(
    (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) &&
      Number.isSafeInteger(+value) &&
      +value >= min &&
      +value <= max,
  );
  return +value;
}
function photo(value) {
  if (!value) return '';
  const file = decodePhoto(value);
  check(file && file.bytes.length <= 512000, 'Ảnh JPEG, WebP hoặc PNG tối đa 500 KB.');
  return 'data:' + file.mime + ';base64,' + value;
}
function oid(value) {
  check(mongoose.isObjectIdOrHexString(value));
  return new mongoose.Types.ObjectId(value);
}
module.exports = { wrap, text, number, check, photo, oid };
