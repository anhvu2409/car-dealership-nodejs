const express = require('express');
const router = express.Router();

// Utils
const JwtUtil = require('../utils/JwtUtil');
const EmailUtil = require('../utils/EmailUtil');

// DAOs
const AdminDAO = require('../models/AdminDAO');
const CategoryDAO = require('../models/CategoryDAO');
const ProductDAO = require('../models/ProductDAO');
const { decodePhoto } = require('../utils/vehicle');
const OrderDAO = require('../models/OrderDAO');
const CustomerDAO = require('../models/CustomerDAO');
const mongoose = require('mongoose');
const { randomBytes } = require('node:crypto');
const { Product, Customer } = require('../models/Models');

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
        }

        const admin = await AdminDAO.selectByUsernameAndPassword(username, password);
        if (!admin || admin.disabled) {
            return res.status(401).json({ success: false, message: 'Tên đăng nhập hoặc mật khẩu chưa đúng.' });
        }

        const token = JwtUtil.genToken(admin.username, 'admin');
        res.json({ success: true, message: 'Authentication successful', token });
    } catch (error) {
        console.error("❌ Login error:", error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
});

router.get('/token', JwtUtil.checkToken, function (req, res) {
    const token = req.headers['x-access-token'] || req.headers['authorization'];
    res.json({ success: true, message: 'Token is valid', token: token });
});

// Category
router.get('/categories', JwtUtil.checkToken, async function (req, res) {
    try {
        res.json(await CategoryDAO.selectAll());
    } catch {
        res.status(503).json({ message: 'Categories temporarily unavailable' });
    }
});

router.post('/categories', JwtUtil.checkToken, async function (req, res) {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) return res.status(400).json({ message: 'Nhập tên danh mục tối đa 100 ký tự.' });
    const category = { name: name };
    const result = await CategoryDAO.insert(category);
    res.json(result);
});

router.put('/categories/:id', JwtUtil.checkToken, async function (req, res) {
    const _id = req.params.id;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) return res.status(400).json({ message: 'Nhập tên danh mục tối đa 100 ký tự.' });
    const category = { _id: _id, name: name };
    const result = await CategoryDAO.update(category);
    res.json(result);
});

router.delete('/categories/:id', JwtUtil.checkToken, async function(req, res) {
    const _id = req.params.id;
    if (!mongoose.isObjectIdOrHexString(_id)) return res.status(400).json({ message: 'Invalid category' });
    try {
        if (await Product.exists({ 'category._id': _id })) {
            return res.status(409).json({ message: 'Hãy chuyển xe sang danh mục khác trước khi xóa.' });
        }
        const result = await CategoryDAO.delete(_id);
        if (!result) return res.status(404).json({ message: 'Category unavailable' });
        res.json(result);
    } catch {
        res.status(500).json({ message: 'Could not delete category' });
    }
});

// Product
router.get('/products', JwtUtil.checkToken, async function (req, res) {
    const sizePage = 4;
    try {
        const total = await ProductDAO.count();
        const noPages = Math.ceil(total / sizePage);
        const requested = Number.parseInt(req.query.page, 10) || 1;
        const curPage = Math.max(1, Math.min(requested, noPages));
        const products = await ProductDAO.page((curPage - 1) * sizePage, sizePage);
        res.json({ products, curPage, noPages });
    } catch {
        res.status(500).json({ message: 'Inventory unavailable' });
    }
});

async function saveVehicle(req, res) {
    const { name, price, category: cid, image, brand, seats, fuel, sample } = req.body;
    const id = req.params.id;
    if ((id && !mongoose.isObjectIdOrHexString(id)) || typeof name !== 'string' || !name.trim() || name.trim().length > 160 ||
        !Number.isSafeInteger(price) || price <= 0 || !mongoose.isObjectIdOrHexString(cid) ||
        !decodePhoto(image) ||
        (brand !== undefined && (typeof brand !== 'string' || brand.length > 60)) ||
        (fuel !== undefined && (typeof fuel !== 'string' || fuel.length > 40)) ||
        (seats != null && (!Number.isInteger(seats) || seats < 1 || seats > 99)) ||
        (sample !== undefined && typeof sample !== 'boolean')) {
        return res.status(400).json({ message: 'Check vehicle details, whole VND price, and JPEG, PNG or WebP photo.' });
    }
    const category = await CategoryDAO.selectByID(cid);
    if (!category) return res.status(400).json({ message: 'Select an existing category.' });
    const vehicle = { name: name.trim(), price, image, category, brand: brand?.trim(), seats, fuel: fuel?.trim(), sample };
    try {
        const result = await ProductDAO.save({ ...vehicle, _id: id });
        if (!result) return res.status(404).json({ message: 'Xe hoặc danh mục không tồn tại.' });
        res.json(result);
    } catch { res.sendStatus(503); }
}

router.post('/products', JwtUtil.checkToken, saveVehicle);
router.put('/products/:id', JwtUtil.checkToken, saveVehicle);

router.delete('/products/:id', JwtUtil.checkToken, async function (req, res) {
    const _id = req.params.id;
    if (!mongoose.isObjectIdOrHexString(_id)) return res.sendStatus(400);
    try {
        const result = await ProductDAO.delete(_id);
        if (!result) return res.sendStatus(404);
        res.json(result);
    } catch(e) {
        if(e.stock)return res.status(409).json({message:'Xe đã có lịch sử nhập kho.'});
        res.sendStatus(503);
    }
});

// Orders
router.get('/orders/customer/:id', JwtUtil.checkToken, async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(400).json({ message: 'Invalid customer ID' });
    const orders = await OrderDAO.getOrdersByCustomer(req.params.id);
    res.json(orders);
});
router.get("/orders", JwtUtil.checkToken, async (req, res) => {
    try {

        const orders = await OrderDAO.find();

        res.json(orders || []);
    } catch (error) {
        console.error("Error fetching orders:", error.message, error.stack);
        res.status(500).json({ error: "Failed to fetch orders" });
    }
});

router.patch("/orders/:id", JwtUtil.checkToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid order ID" });
        }
        if (!status || !["Pending", "Approved", "Shipped", "Delivered", "Cancelled"].includes(status)) {
            return res.status(400).json({ error: "Invalid status" });
        }

        const order = await OrderDAO.updateOrderStatus(id, status);
        if (!order) {
            return res.status(404).json({ error: "Order not found" });
        }
        res.json({ message: "Order status updated", order });
    } catch (error) {
        console.error("Error updating order status:", error.message, error.stack);
        res.status(500).json({ error: "Failed to update order status" });
    }
});

// Customer
router.get('/customers', JwtUtil.checkToken, async function (req, res) {
    const customers = await CustomerDAO.selectAll();
    res.json(customers);
});

router.put('/customers/deactive/:id', JwtUtil.checkToken, async function (req, res) {
    const _id = req.params.id;
    if (!mongoose.isObjectIdOrHexString(_id)) return res.sendStatus(400);
    try {
        const result = await Customer.updateOne({ _id, active: 1 },
            { $set: { active: 0, token: randomBytes(32).toString('hex') } });
        if (!result.matchedCount) return res.sendStatus(404);
        res.json({ success: true });
    } catch {
        res.sendStatus(503);
    }
});

router.get('/customers/sendmail/:id', JwtUtil.checkToken, async function (req, res) {
    const _id = req.params.id;
    const cust = await CustomerDAO.selectByID(_id);
    if (cust && cust.active === 0 && cust.token) {
        const send = await EmailUtil.send(cust.email, cust._id, cust.token).catch(() => false);
        if (send) {
            res.json({ success: true, message: 'Please check email' });
        } else {
            res.json({ success: false, message: 'Email failure' });
        }
    } else {
        res.json({ success: false, message: 'Not exists customer' });
    }
});

module.exports = router;