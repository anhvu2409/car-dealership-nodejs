// Test gateways only. Redirects never change inventory or mark a deposit paid.
const crypto = require('node:crypto');
const QR = require('qrcode');
const { check, oid } = require('../api/common');
const env = process.env;
function methods() {
  const result = ['desk'];
  if (/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(env.PAYMENT_ORIGIN)) {
    if (env.VNP_TMN && env.VNP_SECRET) result.push('vnpay');
    if (env.MOMO_PARTNER && env.MOMO_KEY && env.MOMO_SECRET) result.push('momo');
  }
  return result;
}
const stamp = (d) => new Date(+d + 25200000).toISOString().slice(0, 19).replace(/\D/g, '');
function signature(data, vn) {
  const keys = Object.keys(data).sort();
  const raw = vn
    ? new URLSearchParams(keys.map((key) => [key, data[key]])).toString()
    : keys.map((k) => k + '=' + data[k]).join('&');
  const hash = crypto
    .createHmac(vn ? 'sha512' : 'sha256', vn ? env.VNP_SECRET : env.MOMO_SECRET)
    .update(raw)
    .digest('hex');
  return { hash, raw };
}
async function checkout(row, ip) {
  if (row.method === 'desk') return {};
  const id = String(row._id),
    origin = env.PAYMENT_ORIGIN;
  let url;
  if (row.method === 'vnpay') {
    const { hash, raw } = signature(
      {
        vnp_Version: '2.1.0',
        vnp_Command: 'pay',
        vnp_TmnCode: env.VNP_TMN,
        vnp_Amount: row.amount * 100,
        vnp_CreateDate: stamp(row.createdAt),
        vnp_ExpireDate: stamp(row.until),
        vnp_CurrCode: 'VND',
        vnp_IpAddr: ip.replace(/^::ffff:/, '').replace(/^::1$/, '127.0.0.1'),
        vnp_Locale: 'vn',
        vnp_OrderInfo: 'TPV ' + id,
        vnp_OrderType: 'other',
        vnp_ReturnUrl: origin + '/profile',
        vnp_TxnRef: id,
      },
      true,
    );
    url = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?' + raw + '&vnp_SecureHash=' + hash;
  } else {
    const data = {
      partnerCode: env.MOMO_PARTNER,
      requestId: id,
      amount: row.amount,
      orderId: id,
      orderInfo: 'TPV ' + id,
      redirectUrl: origin + '/profile',
      ipnUrl: origin + '/api/payments/momo',
      requestType: 'captureWallet',
      extraData: '',
    };
    const response = await fetch('https://test-payment.momo.vn/v2/gateway/api/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        ...data,
        lang: 'vi',
        signature: signature({ ...data, accessKey: env.MOMO_KEY }).hash,
      }),
    });
    const result = await response.json();
    check(result.resultCode === 0 && /^https:\/\/([a-z0-9-]+\.)*momo\.vn\//i.test(result.payUrl));
    url = result.payUrl;
  }
  return { url, qr: await QR.toDataURL(url) };
}
function verifyVN(input) {
  check(methods().includes('vnpay') && input.vnp_TmnCode === env.VNP_TMN);
  const { vnp_SecureHash, vnp_SecureHashType, ...data } = input;
  check(
    Object.values(data).every((v) => typeof v === 'string') && signature(data, true).hash === vnp_SecureHash,
  );
  if (data.vnp_ResponseCode !== '00' || data.vnp_TransactionStatus !== '00') return null;
  return [oid(data.vnp_TxnRef), 'vnpay', Number(data.vnp_Amount) / 100, data.vnp_TransactionNo];
}
function verifyMoMo(input) {
  check(methods().includes('momo') && input.partnerCode === env.MOMO_PARTNER);
  const data = { accessKey: env.MOMO_KEY };
  for (const key of [
    'amount',
    'extraData',
    'message',
    'orderId',
    'orderInfo',
    'orderType',
    'partnerCode',
    'payType',
    'requestId',
    'responseTime',
    'resultCode',
    'transId',
  ]) {
    check(['string', 'number'].includes(typeof input[key]));
    data[key] = input[key];
  }
  check(signature(data).hash === input.signature && data.orderId === data.requestId);
  if (data.resultCode !== 0) return null;
  return [oid(data.orderId), 'momo', Number(data.amount), String(data.transId)];
}
module.exports = { methods, checkout, verifyVN, verifyMoMo };
