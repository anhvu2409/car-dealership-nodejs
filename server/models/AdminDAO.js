require('../utils/MongooseUtil');
const bcrypt = require('bcryptjs');
const { Admin } = require('./Models');

module.exports = {
    async selectByUsernameAndPassword(username, password) {
        const admin = await Admin.findOne({ username });
        if (!admin || typeof admin.password !== 'string') return null;
        const hashed = /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(admin.password);
        const matches = hashed ? await bcrypt.compare(password, admin.password) : admin.password === password;
        return matches ? admin : null;
    }
};
