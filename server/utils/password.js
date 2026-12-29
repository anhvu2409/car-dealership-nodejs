const bcrypt = require('bcryptjs');
const legacy = require('./CryptoUtil');

async function matches(input, stored) {
    if (typeof stored !== 'string') return false;
    if (/^[a-f0-9]{32}$/.test(stored)) return legacy.md5(input) === stored;
    if (Buffer.byteLength(input) > 72) return false;
    return bcrypt.compare(input, stored);
}
const hash = input => bcrypt.hash(input, 12);
module.exports = { matches, hash };
