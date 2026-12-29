const { Content } = require('../models/Market');
const { check, oid } = require('./common');

const kinds = ['part', 'service', 'news'];
// These read-only defaults keep an existing showroom useful without a data
// migration. Editing or hiding a default creates a persistent override by ID.
const defaults = require('./libraryDefaults').map(({ key, ...item }) => ({
  ...item, visible: item.kind !== 'news', _id: '7470766175746f000000' + key,
}));
function starter(id) {
  return defaults.find((row) => row._id === String(id));
}

function present(row) {
  const base = starter(row._id);
  if (!base || row.kind === 'news') return row;
  return {
    ...row,
    price: row.price ?? base.price,
    sku: row.sku ?? base.sku,
    cover: row.image ? '' : '/api/customer/workshop-photos/' + base.art + '.jpg',
  };
}

async function list(kind) {
  const filter = kind ? { kind } : {};
  const rows = await Content.aggregate([
    { $match: filter },
    { $sort: { _id: -1 } },
    ...(kind ? [{ $set: {
      image: { $ne: [{ $ifNull: ['$image', ''] }, ''] },
      body: { $substrCP: [{ $ifNull: ['$body', ''] }, 0, 180] },
      bodyEn: { $substrCP: [{ $ifNull: ['$bodyEn', ''] }, 0, 180] },
    } }] : []),
  ]);
  const saved = new Set(rows.map((r) => String(r._id)));
  return rows.concat(defaults.filter((d) => (!kind || kind === d.kind) && !saved.has(d._id))).map(present);
}

async function get(kind, id) {
  const entry = await Content.findById(oid(id)).lean() || starter(id);
  check(entry && entry.visible && entry.kind === kind && kinds.includes(kind),
    'Nội dung này không còn được đăng.', 404);
  return present(entry);
}

async function update(id, fields) {
  const base = starter(id);
  if (base && fields.kind) check(fields.kind === base.kind, 'Không thể đổi loại của mục mẫu.');
  const options = { new: true, upsert: Boolean(base) };
  const change = { $set: fields };
  if (base) {
    change.$setOnInsert = Object.fromEntries(Object.entries(base)
      .filter(([key]) => key !== '_id' && !(key in fields)));
  }
  const saved = await Content.findByIdAndUpdate(oid(id), change, options);
  check(saved, 'Không tìm thấy nội dung.', 404);
  return saved;
}
module.exports = { kinds, list, get, update };
