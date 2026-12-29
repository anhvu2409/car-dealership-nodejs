const test = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../api/inquiries');
const contact = { name: 'Test', phone: '0900 000 000' };
const targetId = '000000000000000000000001';
const vehicle = { vehicle: 'Test car', km: 30000, year: 2020 };

test('only accepted fields are persisted', () => {
    const values = validate({ ...contact, type: 'consult', status: 'closed' });
    assert.equal(values.phone, '0900000000');
    assert.ok(!values.status);
    assert.equal(validate({ ...contact, type: 'consult', phone: 'bad' }), null);
});
test('sale, exchange and drive have different requirements', () => {
    assert.ok(validate({ ...contact, type: 'sell', ...vehicle }));
    assert.equal(validate({ ...contact, type: 'sell', ...vehicle, km: -1 }), null);
    assert.equal(validate({ ...contact, type: 'exchange', ...vehicle }), null);
    assert.ok(validate({ ...contact, type: 'exchange', targetId, ...vehicle }));
    assert.equal(validate({ ...contact, type: 'drive', targetId, preferredDate: '2020-01-01' }), null);
    assert.ok(validate({ ...contact, type: 'drive', targetId, preferredDate: '2099-01-01' }));
});
