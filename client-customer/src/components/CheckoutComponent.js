import { tr } from './Display';
import { colors, preferred, colorLabel } from './VehicleInfo';
import { useShowroom } from './Showroom';
import statusText from '../utils/statusText';
import money from '../utils/money';
import { useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';

export default function Checkout() {
  const { mycart, customer, cartBusy, cartError, retryCart, token, clearCart } = useContext(MyContext);
  const { cars } = useShowroom();
  const [choices, pick] = useState({});
  const lookup = (item) => cars.find((c) => c._id === item._id);
  const preference = (item) => choices[item._id] ?? preferred(lookup(item));
  const [name, setName] = useState(null);
  const [voucher, apply] = useState('');
  const [phone, setPhone] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const pending = useRef(null);
  const total = mycart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current || cartBusy || !mycart.length) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const payload = {
        voucher,
        contact: {
          name: (name ?? customer?.name ?? '').trim(),
          phone: (phone ?? customer?.phone ?? '').trim(),
        },
        items: mycart.map((item) => ({
          productId: item._id,
          colorPreference: preference(item),
          quantity: item.quantity,
          price: item.price,
        })),
      };
      const signature = JSON.stringify([customer?._id || token, payload]);
      if (pending.current?.signature !== signature) {
        const bytes = crypto.getRandomValues(new Uint8Array(12));
        pending.current = {
          signature,
          reference: Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(''),
        };
      }
      const { data } = await axios.post(
        '/api/customer/orders',
        { ...payload, reference: pending.current.reference },
        {
          headers: { Authorization: 'Bearer ' + token },
        },
      );
      setReceipt(data.order);
      clearCart();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          tr(
            'Chưa xác nhận được kết quả. Vui lòng kiểm tra đơn trước khi thử lại.',
            'Order status unknown. Check your orders before trying again.',
          ),
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (receipt)
    return (
      <main className="purchase-panel container" role="status">
        <h1>{tr('Đã nhận đơn đặt xe', 'Order received')}</h1>
        <p>
          {tr('Mã đơn', 'Order ID')} <strong>{receipt._id}</strong>
        </p>
        {receipt.discount > 0 && (
          <p>
            {tr('Đã giảm', 'Discount')} {money(receipt.discount)}
          </p>
        )}
        <p>
          {money(receipt.total)} · {statusText(receipt.status)}
        </p>
        <p>
          {tr('Số điện thoại liên hệ', 'Contact number')} {receipt.customer?.phone}.
        </p>
        <Link className="btn btn-primary" to="/orders">
          {tr('Xem đơn của tôi', 'My orders')}
        </Link>
      </main>
    );

  return (
    <main className="purchase-panel container">
      <Link to="/cart">{tr('← Quay lại giỏ hàng', '← Back to cart')}</Link>
      <h1>{tr('Xác nhận đặt xe', 'Confirm order')}</h1>
      {cartBusy ? (
        <p role="status">
          {cartError || tr('Đang tải giỏ hàng…', 'Loading cart…')}{' '}
          {cartError && <button onClick={retryCart}>{tr('Thử lại', 'Retry')}</button>}
        </p>
      ) : !mycart.length ? (
        <p>
          {tr('Giỏ hàng đang trống.', 'Your cart is empty.')}{' '}
          <Link to="/inventory">{tr('Xem kho xe', 'Browse inventory')}</Link>
        </p>
      ) : (
        <form onSubmit={submit}>
          <ul className="purchase-items">
            {mycart.map((item) => (
              <li key={item._id}>
                <span>
                  {item.name} × {item.quantity}
                  <label className="d-block mt-2">
                    {tr('Màu mong muốn', 'Preferred color')}
                    <select
                      className="form-select"
                      value={preference(item)}
                      onChange={(e) => pick({ ...choices, [item._id]: e.target.value })}
                    >
                      <option value="">{tr('Chọn sau', 'Choose later')}</option>
                      {colors(lookup(item)).map((p) => (
                        <option key={p.name} value={p.name}>
                          {colorLabel(p)}
                        </option>
                      ))}
                    </select>
                  </label>
                </span>
                <strong>{money(item.price * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <label>
            {tr('Mã giảm giá', 'Promo code')}
            <input
              className="form-control"
              maxLength={30}
              value={voucher}
              onChange={(e) => apply(e.target.value)}
            />
          </label>
          <p className="purchase-total">
            {tr('Tạm tính', 'Subtotal')} <strong>{money(total)}</strong>
          </p>
          <fieldset disabled={busy}>
            <legend>{tr('Thông tin liên hệ', 'Contact details')}</legend>
            <label>
              {tr('Họ và tên', 'Full name')}
              <input
                className="form-control"
                required
                maxLength={100}
                autoComplete="name"
                value={name ?? customer?.name ?? ''}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              {tr('Số điện thoại', 'Phone number')}
              <input
                className="form-control"
                type="tel"
                required
                minLength={7}
                maxLength={30}
                autoComplete="tel"
                value={phone ?? customer?.phone ?? ''}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
          </fieldset>
          <p>
            {tr(
              'Đại lý sẽ liên hệ để xác nhận tình trạng xe và giá bán. Bạn chưa cần thanh toán ở bước này.',
              'Our team will confirm the price and availability. No payment is required at this step.',
            )}
          </p>
          {error && (
            <p className="alert alert-danger" role="alert">
              {error} <Link to="/orders">{tr('Đơn của tôi', 'My orders')}</Link>
            </p>
          )}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? tr('Đang gửi…', 'Sending…') : tr('Gửi đơn đặt xe', 'Place order')}
          </button>
        </form>
      )}
    </main>
  );
}
