const router = require('express').Router();
const mongoose = require('mongoose');
const { Product, Category, Preferences } = require('../models/Models');
const { currentCategories } = require('../models/ProductDAO');
const { fold } = require('../utils/vehicle');
const estimate = require('../utils/estimate');
const verify = require('../utils/verifyCustomer');

const bad = res => res.status(400).json({ message: 'Thông tin không hợp lệ.' });
const wrap = fn => async (req, res) => {
    try { await fn(req, res); }
    catch (err) {
        console.error('Showroom', err.name, err.code);
        res.status(503).json({ message: 'Chưa thể tải dữ liệu. Vui lòng thử lại.' });
    }
};

router.get('/inventory', wrap(async (req, res) => {
    const q = req.query;
    if (Object.entries(q).some(([k,v]) => typeof v !== 'string' || (k !== 'ids' && v.length > 160))) return bad(res);
    const { brand, body, fuel, seats, sort, cid, ids } = q;
    const page = Number(q.page || 1);
    const limit = Number(q.limit || 12);
    const budget = q.budget || q.max;
    if (!Number.isInteger(page) || page < 1 || page > 100000 ||
        !Number.isInteger(limit) || limit < 1 || limit > 48 ||
        (sort && !['low','high','new'].includes(sort)) ||
        (cid && !mongoose.isObjectIdOrHexString(cid)) ||
        (seats && (!Number.isInteger(+seats) || +seats < 1 || +seats > 99)) ||
        (budget && (!Number.isSafeInteger(+budget) || +budget < 0))) return bad(res);

    const filter = {};
    if(q.condition){
        if(!['new','used'].includes(q.condition))return bad(res);
        filter.condition=q.condition;
    }
    if(q.transmission)filter.transmission=q.transmission;
    if(q.year){
        if(!/^\d{4}$/.test(q.year))return bad(res);
        filter.year=Number(q.year);
    }
    if (brand) filter.brand = brand;
    if (fuel) filter.fuel = fuel;
    if (seats) filter.seats = +seats;
    if (budget) filter.price = { $lte: +budget };
    if (ids !== undefined) {
        const list = ids ? ids.split(',') : [];
        if (list.length > 200 || list.some(id => !mongoose.isObjectIdOrHexString(id))) return bad(res);
        filter._id = { $in: list };
    }
    if (cid) filter['category._id'] = cid;
    const terms = [q.q, q.keyword].filter(Boolean).map(fold).filter(Boolean);
    if (body || terms.length) {
        const categories = await Category.find().lean();
        if (body) filter['category._id'] = { $in: categories.filter(c =>
            (!cid || String(c._id) === cid) && c.name === body).map(c=>c._id) };
        if (terms.length) filter.$and = terms.map(term => ({
            $or: [
                { searchKey: { $regex: term } },
                { 'category._id': { $in: categories.filter(c =>
                    fold(c.name + (c.name === 'Pickup' ? ' bán tải' : '')).includes(term)).map(c => c._id) } }
            ]
        }));
    }
    const ordering = sort === 'low' || sort === 'high' ? { price: sort === 'low' ? 1 : -1, _id: 1 } : { cdate: -1, _id: 1 };
    const total = await Product.countDocuments(filter);
    const pages = Math.ceil(total / limit);
    const current = Math.min(page, pages || 1);
    const products = await Product.find(filter).sort(ordering).skip((current-1)*limit).limit(limit).lean();
    res.json({ products: await currentCategories(products), total, page: current, pages });
}));

router.post('/products/:id/estimate', wrap(async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return bad(res);
    const { percent, rate, months } = req.body || {};
    const car = await Product.findById(req.params.id).select('price').lean();
    if (!car) return res.sendStatus(404);
    const result = estimate(car.price, percent, rate, months);
    if (!result) return bad(res);
    res.json(result);
}));

function lists(doc) {
    return { saved: doc?.saved || [], compare: doc?.compare || [] };
}
router.get('/preferences', verify, wrap(async (req,res) => {
    res.json(lists(await Preferences.findById(req.customer._id).lean()));
}));

// Merge guest selections without replacing changes made on another device.
router.post('/preferences/merge', verify, wrap(async (req,res) => {
    const { saved = [], compare = [] } = req.body || {};
    if (!Array.isArray(saved) || !Array.isArray(compare) || saved.length > 200 || compare.length > 3 ||
        [...saved,...compare].some(id => !mongoose.isObjectIdOrHexString(id))) return bad(res);
    const ids = await Product.find({ _id: { $in: [...saved,...compare] } }).select('_id').lean();
    const valid = new Map(ids.map(p => [String(p._id),p._id]));
    function merge(field, values, max) {
        return { $slice: [{ $reduce: {
            input: values.map(id => valid.get(id)).filter(Boolean),
            initialValue: { $ifNull: ['$' + field, []] },
            in: { $cond: [{ $in: ['$$this','$$value'] },'$$value',{ $concatArrays: ['$$value',['$$this']] }] }
        } }, max] };
    }
    const updated = await Preferences.findOneAndUpdate({ _id: req.customer._id }, [{
        $set: { saved: merge('saved',saved,200), compare: merge('compare',compare,3) }
    }], { new: true, upsert: true }).lean();
    res.json(lists(updated));
}));

router.patch('/preferences', verify, wrap(async (req,res) => {
    const { list, productId, selected } = req.body || {};
    if (!['saved','compare'].includes(list) || typeof selected !== 'boolean' ||
        !mongoose.isObjectIdOrHexString(productId)) return bad(res);
    const _id = req.customer._id;
    if (selected && !await Product.exists({ _id: productId })) return res.sendStatus(404);
    const max = list === 'compare' ? 3 : 200;
    if (selected) await Preferences.updateOne({ _id }, { $setOnInsert: { saved: [], compare: [] } }, { upsert: true });
    const filter = { _id };
    if (selected) filter.$or = [{ [list]: productId }, { [list+'.'+(max-1)]: { $exists: false } }];
    const update = { [selected ? '$addToSet' : '$pull']: { [list]: productId } };
    const updated = await Preferences.findOneAndUpdate(filter, update, { new: true }).lean();
    if (selected && !updated) return res.status(409).json({ message: 'Danh sách đã đạt giới hạn ' + max + ' xe.' });
    res.json(lists(updated));
}));
module.exports = router;
