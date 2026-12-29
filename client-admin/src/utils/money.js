const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export default function money(value) {
  return vnd.format(value ?? 0);
}
