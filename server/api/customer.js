const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Utils
const Password = require('../utils/password');
const verifyCustomer = require('../utils/verifyCustomer');
const JwtUtil = require('../utils/JwtUtil');
const EmailUtil = require('../utils/EmailUtil');

// DAOs
const CategoryDAO = require('../models/CategoryDAO');
const ProductDAO = require('../models/ProductDAO');
const CustomerDAO = require('../models/CustomerDAO');
const OrderDAO = require("../models/OrderDAO");
const CartDAO = require("../models/CartDAO");
const { Customer, Product, Order } = require("../models/Models");

function catalogList(load) {
    return async (req, res) => {
        try {
            res.json(await load(req));
        } catch (error) {
            console.error('Catalog read failed', error.name, error.code);
            res.status(503).json({ message: 'Catalog temporarily unavailable' });
        }
    };
}

router.get('/categories', catalogList(() => CategoryDAO.selectAll()));

router.get('/catalog', catalogList(async () => {
    const products = await Product.find({})
        .sort({ cdate: -1, _id: 1 }).lean();
    return ProductDAO.currentCategories(products);
}));

router.get('/brands', catalogList(async () => (await Product.distinct('brand')).filter(Boolean).sort()));

router.get('/products/:id/photo', async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.sendStatus(400);
    try {
        const photo = await ProductDAO.photo(req.params.id);
        if (!photo) return res.sendStatus(404);
        res.set('Cache-Control', 'public, max-age=0, must-revalidate').type(photo.mime).send(photo.bytes);
    } catch {
        res.sendStatus(503);
    }
});

router.get('/products/new', catalogList(() => ProductDAO.selectTopNew(3)));
router.get('/products/hot', catalogList(() => ProductDAO.selectTopHot(3)));
router.get('/products/category/:cid', catalogList(req => ProductDAO.selectByCatID(req.params.cid)));
router.get('/products/search/:keyword', catalogList(req => ProductDAO.selectByKeyword(req.params.keyword)));

router.get('/products/:id', catalogList(req => ProductDAO.selectByID(req.params.id)));

// Serialize retries for the same username or address within this server process.
const registrations = new Set();
const activationCooldowns = new Set();

async function deliverActivation(customer, created, res) {
    const key = String(customer._id);
    if (activationCooldowns.has(key)) {
        return res.status(429).json({ success: false, message: 'Vui lòng chờ một phút trước khi yêu cầu gửi lại email.' });
    }
    try {
        const accepted = await EmailUtil.send(customer.email, customer._id, customer.token);
        if (!accepted) throw new Error('Recipient rejected');
        activationCooldowns.add(key);
        setTimeout(() => activationCooldowns.delete(key), 60000).unref();
        return res.status(created ? 201 : 200).json({
            success: true, message: 'Kiểm tra hộp thư để lấy mã khách hàng và mã kích hoạt.'
        });
    } catch (error) {
        console.error('Activation email delivery failed', error.code, error.responseCode);
        return res.status(503).json({
            success: false, pending: true,
            message: 'Tài khoản đang chờ kích hoạt. Chưa gửi được email. Hãy nhập lại thông tin đăng ký cũ để gửi lại mã.'
        });
    }
}

router.post('/register', async (req, res) => {
    const { username, password, name, phone, email } = req.body;
    if (![username, password, email].every(value => typeof value === 'string' && value.trim()) ||
        !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Nhập tên đăng nhập, mật khẩu và email hợp lệ.' });
    }
    const keys = ['user:' + username, 'email:' + email.toLowerCase()];
    if (keys.some(key => registrations.has(key))) {
        return res.status(409).json({ success: false, message: 'Đang xử lý đăng ký. Vui lòng chờ.' });
    }
    keys.forEach(key => registrations.add(key));
    try {
        const matches = await CustomerDAO.registrationMatches(username, email);
        const existing = matches.find(account => account.username === username && account.email === email);
        if (matches.length && !existing) {
            const fields = {};
            if (matches.some(account => account.username === username)) {
                fields.username = 'Tên đăng nhập đã có người dùng. Vui lòng chọn tên khác.';
            }
            if (matches.some(account => account.email === email)) {
                fields.email = 'Email này đã đăng ký. Hãy dùng tên đăng nhập và mật khẩu cũ để yêu cầu gửi lại mã hoặc dùng email khác.';
            }
            return res.status(409).json({ success: false, fields, message: Object.values(fields).join(' ') });
        }
        if (existing && existing.active !== 0) {
            return res.status(409).json({ success: false, message: 'Tài khoản đã tồn tại. Vui lòng đăng nhập.' });
        }
        if (!existing && Buffer.byteLength(password) > 72) {
            return res.status(400).json({ message: 'Mật khẩu quá dài. Tối đa 72 byte.' });
        }
        if (existing && !await Password.matches(password, existing.password)) {
            return res.status(409).json({
                success: false, pending: true,
                message: 'Nhập đúng mật khẩu đã đăng ký để gửi lại mã kích hoạt.'
            });
        }
        if (existing && !existing.token) {
            return res.status(409).json({ success: false, message: 'Không thể kích hoạt tài khoản. Vui lòng liên hệ đại lý.' });
        }

        if (!EmailUtil.isConfigured()) {
            return res.status(503).json({ success: false, message: 'Chưa thể gửi email kích hoạt. Vui lòng liên hệ đại lý.' });
        }
        if (existing) return await deliverActivation(existing, false, res);

        // Fail before inserting a new account if Gmail rejects the sender.
        try {
            await EmailUtil.verify();
        } catch (error) {
            console.error('Activation email unavailable', error.code, error.responseCode);
            return res.status(503).json({
                success: false, message: 'Dịch vụ email tạm thời không hoạt động. Chưa tạo tài khoản. Vui lòng thử lại sau.'
            });
        }
        const customer = await CustomerDAO.insert({
            _id: new mongoose.Types.ObjectId(), username, password: await Password.hash(password), name, phone, email,
            active: 0, token: JwtUtil.genToken(username, 'activation')
        });
        if (!customer) return res.status(500).json({ success: false, message: 'Không thể tạo tài khoản.' });
        return await deliverActivation(customer, true, res);
    } catch (error) {
        console.error('Registration failed', error.name, error.code);
        return res.status(500).json({ success: false, message: 'Đăng ký chưa thành công. Vui lòng thử lại sau.' });
    } finally {
        keys.forEach(key => registrations.delete(key));
    }
});

// Login customer
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
        }
        const customer = await CustomerDAO.selectByUsernameAndPassword(username, password);
        if (!customer) {
            return res.status(401).json({ success: false, message: 'Tên đăng nhập hoặc mật khẩu chưa đúng.' });
        }
        if (customer.active === 0) return res.status(403).json({ success: false, message: 'Vui lòng kích hoạt tài khoản trước khi đăng nhập.' });
        const token = JwtUtil.genToken(customer.username, 'customer', customer.sessionVersion);
        res.json({
            success: true,
            message: 'Authentication successful',
            token,
            customer: {
                _id: customer._id,
                username: customer.username,
                name: customer.name,
                phone: customer.phone,
                email: customer.email,
                active: customer.active
            }
        });
    } catch (error) {
        console.error("❌ Login error:", error);
        res.status(500).json({ success: false, message: `Internal server error: ${error.message}` });
    }
});

// Activate account
router.post('/activate', async (req, res) => {
    try {
        const { _id, token } = req.body;
        if (!mongoose.isObjectIdOrHexString(_id) || typeof token !== 'string' || !token.trim()) return res.status(400).json({ message: 'Mã khách hàng hoặc mã kích hoạt chưa đúng.' });
        const result = await CustomerDAO.active(_id, token, 1);
        if (!result) {
            return res.status(400).json({ message: 'Mã khách hàng hoặc mã kích hoạt chưa đúng.' });
        }
        res.status(200).json({ message: 'Kích hoạt thành công. Bạn có thể đăng nhập ngay.' });
    } catch (error) {
        console.error("Activate error:", error);
        res.status(500).json({ message: `Failed to activate: ${error.message}` });
    }
});

// Profile route
router.get("/profile", verifyCustomer, async (req, res) => {
    try {

        res.json({
            _id: req.customer._id,
            username: req.customer.username,
            name: req.customer.name,
            phone: req.customer.phone, address: req.customer.address, avatar: (await Customer.findById(req.customer._id).select("avatar").lean())?.avatar,
            email: req.customer.email,
            active: req.customer.active
        });
    } catch (error) {
        console.error("Fetch profile failed:", error);
        res.status(500).json({ message: `Failed to fetch profile: ${error.message}` });
    }
});

// Profile by ID (kept for compatibility)
router.get("/profile/:id", verifyCustomer, async (req, res) => {
    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid customer ID" });
        }
        if (req.params.id !== req.customer._id.toString()) {
            return res.status(403).json({ message: "Unauthorized access" });
        }
        const customer = await CustomerDAO.selectByID(req.params.id);
        if (!customer) {
            return res.status(404).json({ message: "Customer not found" });
        }
        res.json({
            _id: customer._id,
            username: customer.username,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
            active: customer.active
        });
    } catch (error) {
        console.error("Fetch customer failed:", error);
        res.status(500).json({ message: `Failed to fetch customer: ${error.message}` });
    }
});

router.get('/cart', verifyCustomer, async (req, res) => {
    try { res.json(await CartDAO.getCart(req.customer._id)); }
    catch { res.sendStatus(503); }
});

router.post(['/cart','/cart/sync'], verifyCustomer, async (req, res) => {
    try {
        const cart = await CartDAO.updateCart(req.customer._id, req.body.items);
        if (!cart) return res.status(400).json({ message: 'Kiểm tra xe và số lượng trong giỏ hàng.' });
        res.json(cart);
    } catch { res.sendStatus(503); }
});

router.delete('/cart', verifyCustomer, async (req, res) => {
    try {
        await CartDAO.clearCart(req.customer._id);
        res.json({ items: [] });
    } catch { res.sendStatus(503); }
});

// Create order
router.post("/orders", verifyCustomer, async (req, res) => {
    try {
        const { items, reference, contact } = req.body;
        if (reference !== undefined && (typeof reference !== 'string' || !/^[a-f0-9]{24}$/.test(reference))) {
            return res.status(400).json({ message: 'Invalid order reference' });
        }
        if (contact !== undefined && (!contact || typeof contact.name !== 'string' || !contact.name.trim() ||
            contact.name.length > 100 || typeof contact.phone !== 'string' || !/^[+0-9 ().-]{7,30}$/.test(contact.phone) || contact.phone.replace(/\D/g, '').length < 7)) {
            return res.status(400).json({ message: 'Nhập họ tên và số điện thoại hợp lệ.' });
        }
        const priorOrder = () => Order.findOne({ _id: reference, 'customer._id': req.customer._id }).lean();
        if (reference) {
            const existing = await priorOrder();
            if (existing) return res.json({ order: existing });
        }
        if (!Array.isArray(items) || !items.length || items.length > 200 || new Set(items.map(x=>x?.productId)).size !== items.length) {
            return res.status(400).json({ message: "Invalid or empty items" });
        }
        for (const item of items) {
            if (!item || !mongoose.isObjectIdOrHexString(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
                return res.status(400).json({ message: 'Xe hoặc số lượng chưa hợp lệ' });
            }
        }
        const products = await Product.find({ _id: { $in: items.map(item => item.productId) } }).select('name price').lean();
        const catalog = new Map(products.map(product => [String(product._id), product]));
        const orderItems = [];
        for (const item of items) {
            const product = catalog.get(item.productId);
            if (!product || product.price !== item.price) {
                return res.status(409).json({ message: 'Thông tin xe đã thay đổi. Vui lòng xóa xe khỏi giỏ rồi thêm lại.' });
            }
            orderItems.push({ product, quantity: item.quantity });
        }
        const total = orderItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
        if (!Number.isSafeInteger(total) || total <= 0) return res.status(400).json({ message: 'Tổng tiền chưa hợp lệ' });
        let discount=0, voucher;
        if(req.body.voucher){
            if(typeof req.body.voucher!=='string')return res.sendStatus(400);
            const offer=await require('../models/Market').Voucher.findOne({code:req.body.voucher.trim().toUpperCase(),active:true,expires:{$gt:new Date()}});
            if(!offer||offer.discount>=total)return res.status(400).json({message:'Mã giảm giá không hợp lệ hoặc đã hết hạn.'});
            discount=offer.discount;
            voucher=offer.code;
        }
        const newOrder = {
            _id: reference ? new mongoose.Types.ObjectId(reference) : new mongoose.Types.ObjectId(),
            cdate: Date.now(),
            total:total-discount, discount, voucher,
            status: "Pending",
            customer: {
                _id: req.customer._id,
                username: req.customer.username,
                name: contact ? contact.name.trim() : req.customer.name,
                phone: contact ? contact.phone.trim() : req.customer.phone,
                email: req.customer.email
            },
            items: orderItems
        };
        const result = await OrderDAO.createOrder(newOrder);
        if(result?.soldOut)return res.status(409).json({message:'Kho không còn đủ xe trống. Vui lòng kiểm tra lại giỏ hàng.'});
        if (!result) {
            const existing = reference && await priorOrder();
            if (existing) return res.json({ order: existing });
            return res.status(500).json({ message: "Không thể tạo đơn hàng" });
        }
        res.status(201).json({ message: "Order placed successfully", order: result });
    } catch (error) {
        console.error("Order creation failed:", error);
        res.status(500).json({ message: `Failed to place order: ${error.message}` });
    }
});

// Get customer orders
router.get("/orders", verifyCustomer, async (req, res) => {
    try {

        const orders = await OrderDAO.getOrdersByCustomer(req.customer._id);
        res.json(orders);
    } catch (error) {
        console.error("Fetch orders failed:", error);
        res.status(500).json({ message: `Failed to fetch orders: ${error.message}` });
    }
});

module.exports = router;
