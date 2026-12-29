const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const MyConstants = require('./MyConstants');

// A username may be present in more than one showroom database.
const audience = () => 'tpv:' + mongoose.connection.name;

const JwtUtil = {
    genToken(username, role = 'customer', version = 0) {
        const token = jwt.sign(
            { username, role, version },
            MyConstants.JWT_SECRET,
            { expiresIn: MyConstants.JWT_EXPIRES, audience: audience() }
        );
        return token;
    },

    verifyToken(token) {
        return jwt.verify(token, MyConstants.JWT_SECRET, { audience: audience() });
    },
    
    checkToken(req, res, next) {
        let token = req.headers['x-access-token'] || req.headers['authorization'];
        if (token && token.startsWith('Bearer ')) {
            token = token.slice(7);
        }
        if (token) {
            jwt.verify(token, MyConstants.JWT_SECRET, { audience: audience() }, (err, decoded) => {
                if (err || decoded?.role !== 'admin') {
                    return res.status(401).json({
                        success: false,
                        message: 'Token is not valid'
                    });
                } else {
                    req.decoded = decoded;
                    next();
                }
            });
        } else {
            return res.status(401).json({
                success: false,
                message: 'Auth token is not supplied'
            });
        }
    }
};

module.exports = JwtUtil;
