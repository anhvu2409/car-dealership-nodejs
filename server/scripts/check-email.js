const mail = require('../utils/EmailUtil');

async function verifyEmail() {
    if (!mail.isConfigured()) {
        console.error('Set EMAIL_USER and EMAIL_PASS in server/.env.');
        process.exitCode = 1;
        return;
    }
    try {
        await mail.verify();
        console.log('Gmail SMTP authentication successful. No email sent.');
    } catch (error) {
        console.error('SMTP verification failed:', error.code, error.responseCode || '');
        if (error.code === 'EAUTH') {
            console.error('Check EMAIL_USER and generate a Gmail app password for that same account.');
        }
        process.exitCode = 1;
    }
}

verifyEmail();
