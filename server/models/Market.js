const { Schema, model } = require('mongoose');
const id = Schema.Types.ObjectId;
function collection(name, fields, indexes = []) {
  const schema = new Schema(fields, { timestamps: true, versionKey: false });
  for (const index of indexes) schema.index(index);
  return model(name, schema);
}
const Notice = collection('Notice', { customer: id, text: String, link: String, read: Boolean }, [
  { customer: 1, createdAt: -1 },
]);
module.exports = {
  Notice,
  notify: (customer, text, link, session) =>
    customer && Notice.create([{ customer, text, link, read: false }], { session }),
  Reset: collection('Reset', {
    _id: id,
    digest: String,
    attempts: Number,
    expires: { type: Date, expires: 0 },
  }),
  Activity: collection('Activity', { _id: id, recent: [id], watch: [id] }),
  StaffLog: collection('StaffLog', { actor: String, path: String, method: String, status: Number }, [
    { createdAt: -1 },
  ]),
  Note: collection('Note', { customer: id, actor: String, text: String, due: String, done: Boolean }, [
    { customer: 1, createdAt: -1 },
  ]),
  Unit: collection(
    'Unit',
    {
      product: id,
      vin: { type: String, unique: true },
      cost: Number,
      soldAt: Date,
      price: Number,
      until: Date,
      hold: id,
      order: id,
    },
    [{ product: 1, soldAt: 1, until: 1 }],
  ),
  Hold: collection(
    'Hold',
    {
      customer: id,
      unit: id,
      product: id,
      name: String,
      amount: Number,
      until: Date,
      state: String,
      method: String,
      providerId: String,
      paidAt: Date,
    },
    [{ customer: 1, createdAt: -1 }],
  ),
  Image: collection('GalleryImage', { product: id, mime: String, bytes: Buffer }, [{ product: 1 }]),
  Content: collection(
    'Content',
    {
      kind: String,
      topic: String,
      topicEn: String,
      titleEn: String,
      bodyEn: String,
      price: Number,
      sku: String,
      art: String,
      country: String,
      models: String,
      title: String,
      body: String,
      image: String,
      link: String,
      visible: Boolean,
    },
    [{ kind: 1, visible: 1 }],
  ),
  Voucher: collection('Voucher', {
    code: { type: String, unique: true },
    discount: Number,
    expires: Date,
    active: Boolean,
  }),
  Message: collection('Message', { customer: id, staff: String, name: String, text: String }, [
    { customer: 1, createdAt: -1 },
  ]),
  Post: collection(
    'Post',
    {
      customer: id,
      kind: String,
      product: id,
      title: String,
      body: String,
      phone: String,
      photo: String,
      rating: Number,
      year: Number,
      km: Number,
      location: String,
      feePercent: Number,
      feeAcceptedAt: Date,
      salePrice: Number,
      feeAmount: Number,
      sellerNet: Number,
      reportedAt: Date,
      feePaidAt: Date,
      feePaidBy: String,
      moderatedBy: String,
      moderatedAt: Date,
      price: Number,
      status: String,
      author: String,
    },
    [
      { kind: 1, status: 1, createdAt: -1 },
      { customer: 1, createdAt: -1 },
    ],
  ),
};
