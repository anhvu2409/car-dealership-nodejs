const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const id = Schema.Types.ObjectId;
const options = { versionKey: false };
const positive = { type: Number, required: true, min: 1, validate: Number.isSafeInteger };
const quantity = { ...positive, max: 99 };
const productId = { type: id, ref: 'Product', required: true };
const customerId = { type: id, ref: 'Customer', required: true };

const Admin = model(
  'Admin',
  new Schema(
    {
      role: { type: String, enum: ['admin', 'manager', 'sales', 'moderator'], default: 'admin' },
      disabled: Boolean,
      username: { type: String, required: true, unique: true },
      password: { type: String, required: true },
    },
    options,
  ),
);

const Customer = model(
  'Customer',
  new Schema(
    {
      username: { type: String, required: true, unique: true },
      email: { type: String, required: true, unique: true },
      password: { type: String, required: true, select: false },
      token: { type: String, select: false },
      address: String,
      avatar: { type: String, select: false },
      sessionVersion: Number,
      holdCounter: { type: Number, select: false },
      googleId: { type: String, unique: true, sparse: true, select: false },
      name: String,
      phone: String,
      active: { type: Number, enum: [0, 1], default: 0 },
    },
    options,
  ),
);

const Category = model(
  'Category',
  new Schema(
    {
      name: { type: String, trim: true, maxlength: 100, required: true, unique: true },
    },
    options,
  ),
);

const productSchema = new Schema(
  {
    name: { type: String, trim: true, required: true, maxlength: 160 },
    price: positive,
    listPrice: { type: Number, min: 1 },
    discountPercent: { type: Number, min: 0, max: 99 },
    brand: String,
    fuel: String,
    seats: { type: Number, min: 1, max: 99, validate: Number.isInteger },
    description: String,
    descriptionEn: String,
    equipment: String,
    safety: String,
    warranty: String,
    origin: String,
    dimensions: String,
    power: Number,
    torque: Number,
    consumption: Number,
    clearance: Number,
    trunk: Number,
    paints: [new Schema({ name: String, hex: String, photo: id }, { _id: false })],
    priceLog: {
      type: [new Schema({ at: Date, price: positive }, { _id: false })],
      select: false,
      default: undefined,
    },
    year: Number,
    km: Number,
    engine: String,
    transmission: String,
    color: String,
    drivetrain: String,
    condition: String,
    inspection: String,
    managed: Boolean,
    gallery: [id],
    spinFrames: { type: [id], default: undefined },
    sample: Boolean,
    cdate: { type: Number, default: Date.now },
    category: { _id: { type: id, ref: 'Category', required: true } },
    searchKey: { type: String, select: false },
    image: { type: String, select: false }, // Read compatibility until the v2 migration completes.
  },
  options,
);
productSchema.index({ cdate: -1, _id: 1 });
productSchema.index({ 'category._id': 1, cdate: -1, _id: 1 });
productSchema.index({ price: 1, _id: 1 });
productSchema.index({ brand: 1, cdate: -1, _id: 1 });
productSchema.index({ fuel: 1, seats: 1, price: 1 });
const Product = model('Product', productSchema);
const VehiclePhoto = model(
  'VehiclePhoto',
  new Schema(
    {
      _id: productId,
      mime: { type: String, enum: ['image/jpeg', 'image/webp', 'image/png'], required: true },
      bytes: { type: Buffer, required: true },
    },
    options,
  ),
  'vehicle_photos',
);

const preferencesSchema = new Schema(
  {
    _id: customerId,
    saved: [productId],
    compare: { type: [productId], validate: (list) => list.length <= 3 },
  },
  { ...options, timestamps: true },
);
const Preferences = model('Preferences', preferencesSchema, 'preferences');

const cartSchema = new Schema(
  {
    customer: { _id: customerId },
    items: [new Schema({ product: { _id: productId }, quantity }, { _id: false })],
    cdate: { type: Number, default: Date.now },
  },
  options,
);
cartSchema.index({ 'customer._id': 1 }, { unique: true });
const Cart = model('Cart', cartSchema);

// Immutable price and contact snapshots are meaningful on orders only.
const orderSchema = new Schema(
  {
    voucher: String,
    discount: Number,
    cdate: { type: Number, default: Date.now },
    total: positive,
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
    customer: { _id: customerId, username: String, name: String, phone: String, email: String },
    items: [
      new Schema(
        {
          product: { _id: productId, name: { type: String, required: true }, price: positive },
          colorPreference: String,
          quantity,
        },
        { _id: false },
      ),
    ],
  },
  options,
);
orderSchema.index({ 'customer._id': 1, cdate: -1 });
orderSchema.index({ status: 1, cdate: -1 });
const Order = model('Order', orderSchema);

module.exports = { Admin, Category, Customer, Product, Order, Cart, Preferences, VehiclePhoto };
