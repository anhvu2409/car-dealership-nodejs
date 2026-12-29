const { createInterface } = require('node:readline/promises');
const { Writable } = require('node:stream');
const bcrypt = require('bcryptjs');
const mongoose = require('../utils/MongooseUtil');
const { Admin } = require('../models/Models');

async function createFirstAdmin() {
    await mongoose.connection.asPromise();
    if (await Admin.exists({})) throw new Error('An administrator already exists.');
    if (!process.stdin.isTTY) throw new Error('Use an interactive terminal.');

    let hidden = false;
    const output = new Writable({
        write(chunk, encoding, done) {
            if (!hidden) process.stdout.write(chunk, encoding);
            done();
        }
    });
    const prompt = createInterface({ input: process.stdin, output, terminal: true });
    try {
        const username = (await prompt.question('Admin username: ')).trim();
        if (!username) throw new Error('A username is required.');
        process.stdout.write('Password (hidden): ');
        hidden = true;
        const password = await prompt.question('');
        process.stdout.write('\nConfirm password: ');
        const confirmation = await prompt.question('');
        hidden = false;
        process.stdout.write('\n');
        if (password !== confirmation) throw new Error('Passwords do not match.');
        if (password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Use at least 12 characters and at most 72 bytes.');
        const answer = await prompt.question('Create admin in database ' + mongoose.connection.name + '? [y/N] ');
        if (answer.trim().toLowerCase() !== 'y') return;
        // Concurrent first-run commands must use the same unique document ID.
        await Admin.create({ _id: new mongoose.Types.ObjectId('000000000000000000000001'), username, password: await bcrypt.hash(password, 12) });
        console.log('Admin created. Open /admin to sign in.');
    } finally { prompt.close(); }
}

createFirstAdmin().catch(err => {
    console.error(err.code === 11000 ? 'An administrator already exists.' : err.message);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
