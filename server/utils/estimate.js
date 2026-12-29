function estimate(price, percent, rate, months) {
    if (![price, percent, rate, months].every(Number.isFinite) || price <= 0 ||
        percent < 0 || percent > 100 || rate < 0 || rate > 100 ||
        !Number.isInteger(months) || months < 1 || months > 360) return null;
    const upfront = Math.round(price * percent / 100);
    const principal = price - upfront;
    const r = rate / 1200;
    const payment = r ? principal * r / -Math.expm1(-months * Math.log1p(r)) : principal / months;
    return { price, upfront, principal, monthly: Math.round(payment), interest: Math.round(payment * months - principal) };
}
module.exports = estimate;
