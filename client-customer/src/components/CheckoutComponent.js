import statusText from '../utils/statusText';
import money from '../utils/money';
import { useContext, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';

export default function Checkout() {
  const { mycart, customer, cartBusy, cartError, retryCart, token, clearCart } = useContext(MyContext);
  const [name, setName] = useState(null);
  const [voucher,apply]=useState('');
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
      const payload = { voucher,
        contact: { name: (name ?? customer?.name ?? '').trim(), phone: (phone ?? customer?.phone ?? '').trim() },
        items: mycart.map(item => ({ productId: item._id, quantity: item.quantity, price: item.price }))
      };
      const signature = JSON.stringify([customer?._id || token, payload]);
      if (pending.current?.signature !== signature) {
        const bytes = crypto.getRandomValues(new Uint8Array(12));
        pending.current = { signature, reference: Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('') };
      }
      const { data } = await axios.post('/api/customer/orders', { ...payload, reference: pending.current.reference }, {
        headers: { Authorization: 'Bearer ' + token }
      });
      setReceipt(data.order);
      clearCart();
    } catch (err) {
      setError(err.response?.data?.message || 'Chưa xác nhận được kết quả. Vui lòng kiểm tra đơn trước khi thử lại.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (receipt) return <main className="purchase-panel container" role="status">
    <h1>Đã nhận đơn đặt xe</h1><p>Mã đơn <strong>{receipt._id}</strong></p>
    {receipt.discount>0&&<p>Đã giảm {money(receipt.discount)}</p>}<p>{money(receipt.total)} · {statusText(receipt.status)}</p>
    <p>Số điện thoại liên hệ {receipt.customer?.phone}.</p>
    <Link className="btn btn-primary" to="/orders">Xem đơn của tôi</Link>
  </main>;

  return <main className="purchase-panel container">
    <Link to="/cart">← Quay lại giỏ hàng</Link><h1>Xác nhận đặt xe</h1>
    {cartBusy ? <p role="status">{cartError || 'Đang tải giỏ hàng…'} {cartError && <button onClick={retryCart}>Thử lại</button>}</p>
      : !mycart.length ? <p>Giỏ hàng đang trống. <Link to="/inventory">Xem kho xe</Link></p>
      : <form onSubmit={submit}>
        <ul className="purchase-items">{mycart.map(item => <li key={item._id}><span>{item.name} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></li>)}</ul>
        <label>Mã giảm giá<input className="form-control" maxLength={30} value={voucher} onChange={e=>apply(e.target.value)}/></label><p className="purchase-total">Tạm tính <strong>{money(total)}</strong></p>
        <fieldset disabled={busy}><legend>Thông tin liên hệ</legend>
          <label>Họ và tên<input className="form-control" required maxLength={100} autoComplete="name" value={name ?? customer?.name ?? ''} onChange={e => setName(e.target.value)} /></label>
          <label>Số điện thoại<input className="form-control" type="tel" required minLength={7} maxLength={30} autoComplete="tel" value={phone ?? customer?.phone ?? ''} onChange={e => setPhone(e.target.value)} /></label>
        </fieldset>
        <p>Đại lý sẽ liên hệ để xác nhận tình trạng xe và giá bán. Bạn chưa cần thanh toán ở bước này.</p>
        {error && <p className="alert alert-danger" role="alert">{error} <Link to="/orders">Đơn của tôi</Link></p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi đơn đặt xe'}</button>
      </form>}
  </main>;
}
