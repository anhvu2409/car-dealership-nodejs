const dotenv = require('dotenv');
const envPath = require('path').join(__dirname, '..', '.env');
const openAIKey = process.env.OPENAI_API_KEY;
const mailUser = process.env.EMAIL_USER;
const mailPassword = process.env.EMAIL_PASS;
dotenv.config({ path: envPath });

const MyConstants = {
    MONGODB_URI: process.env.MONGODB_URI,
    DB_SERVER: process.env.DB_SERVER,
    DB_USER: process.env.DB_USER,
    DB_PASS: process.env.DB_PASS,
    DB_DATABASE: process.env.DB_DATABASE,
    assistantKey() {
        if (openAIKey !== undefined) return openAIKey.trim();
        const { parsed = {} } = dotenv.config({ path: envPath, processEnv: {} });
        return parsed.OPENAI_API_KEY?.trim() || '';
    },
    // Re-read just the mail settings for each operation, preserving shell overrides.
    mailCredentials() {
        const { parsed = {} } = dotenv.config({ path: envPath, processEnv: {} });
        return {
            user: (mailUser ?? parsed.EMAIL_USER)?.trim(),
            pass: (mailPassword ?? parsed.EMAIL_PASS)?.replace(/\s/g, '')
        };
    },
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES: process.env.JWT_EXPIRES,
    PORT: process.env.PORT || 9999,
};

module.exports = MyConstants;
