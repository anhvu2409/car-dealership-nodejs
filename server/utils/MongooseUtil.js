const mongoose = require('mongoose');
const MyConstants = require('./MyConstants');

const getMongoUri = () => {
    if (MyConstants.MONGODB_URI && MyConstants.MONGODB_URI.trim()) {
        return MyConstants.MONGODB_URI.trim();
    }

    const required = ['DB_SERVER', 'DB_USER', 'DB_PASS', 'DB_DATABASE'];
    const missing = required.filter((key) => !MyConstants[key] || !MyConstants[key].trim());
    if (missing.length) {
        throw new Error(`Missing MongoDB configuration: ${missing.join(', ')}. Fill server/.env or set MONGODB_URI.`);
    }

    const user = encodeURIComponent(MyConstants.DB_USER);
    const password = encodeURIComponent(MyConstants.DB_PASS);
    const database = encodeURIComponent(MyConstants.DB_DATABASE.trim());
    return `mongodb+srv://${user}:${password}@${MyConstants.DB_SERVER.trim()}/${database}`;
};

const connectDB = async () => {
    try {
        const uri = getMongoUri();
        // A cluster-only URI from Atlas would otherwise silently open "test".
        const address = uri.slice(uri.indexOf('://') + 3).split('?')[0];
        const options = {};
        if (!address.includes('/') || address.endsWith('/')) {
            const dbName = MyConstants.DB_DATABASE?.trim();
            if (!dbName) throw new Error('Set DB_DATABASE or include a database name in MONGODB_URI.');
            options.dbName = dbName;
        }
        await mongoose.connect(uri, options);
        console.log(`✅ MongoDB Connected: ${mongoose.connection.name}`);
    } catch (err) {
        console.error(`❌ MongoDB Connection Error: ${err.message}`);
        process.exit(1);
    }
};

connectDB();
module.exports = mongoose;
