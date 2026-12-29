import { english } from '../components/Display';
const vnd = new Intl.NumberFormat(english ? 'en-US' : 'vi-VN', { style: 'currency', currency: 'VND' });

export default function money(value) {
  return vnd.format(value ?? 0);
}
