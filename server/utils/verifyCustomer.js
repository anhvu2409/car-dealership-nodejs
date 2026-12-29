const JwtUtil = require('./JwtUtil');
const { Customer } = require('../models/Models');

async function verifyCustomer(req, res, next) {
    res.set('Cache-Control', 'no-store');
    const raw = req.headers.authorization;
    if (!raw) return res.sendStatus(401);
    let user;
    try { user = JwtUtil.verifyToken(raw.replace(/^Bearer /, '')); }
    catch { return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn.' }); }
    if (user.role !== 'customer' || typeof user.username !== 'string') return res.sendStatus(401);
    try {
        req.customer = await Customer.findOne({ username: user.username, active: 1 }).lean();
        if (!req.customer || (user.version || 0) !== (req.customer.sessionVersion || 0)) return res.sendStatus(401);
    } catch { return res.sendStatus(503); }
    next();
}

module.exports = verifyCustomer;
