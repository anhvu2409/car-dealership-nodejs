const nodemailer = require('nodemailer');
const MyConstants = require('./MyConstants');

function gmail(auth) {
    return nodemailer.createTransport({
        service: 'gmail',
        auth,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000
    });
}

module.exports = {
    isConfigured() {
        const { user, pass } = MyConstants.mailCredentials();
        return Boolean(user && pass);
    },

    verify() {
        return gmail(MyConstants.mailCredentials()).verify();
    },

    async sendReset(email, code) {
        const auth = MyConstants.mailCredentials();
        const result = await gmail(auth).sendMail({
            from: auth.user, to: email, subject: 'Đặt lại mật khẩu TPV Auto',
            text: 'Mã xác nhận của bạn là ' + code + '. Mã có hiệu lực 10 phút. Không chia sẻ mã với người khác.'
        });
        return result.accepted.length > 0;
    },

    async send(email, id, token) {
        const auth = MyConstants.mailCredentials();
        const result = await gmail(auth).sendMail({
            from: auth.user,
            to: email,
            subject: 'Kích hoạt tài khoản TPV Auto',
            text: [
                'Nhập hai mã dưới đây tại mục Kích hoạt tài khoản trên TPV Auto.',
                'Mã khách hàng — ' + id,
                'Mã kích hoạt — ' + token
            ].join('\n')
        });
        return result.accepted.length > 0;
    }
};
