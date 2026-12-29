import money from '../utils/money';
import { tr } from './Display';
import { Slots, Valuation } from './VehicleExtras';
import { useContext, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import { useShowroom, Results, Icon } from './Showroom';
import productImage from '../utils/productImage';

const types = {
  buy: [
    tr('Liên hệ mua xe', 'Contact the dealer'),
    tr(
      'Để lại tên và số điện thoại. Đại lý sẽ gọi lại để xác nhận giá và tình trạng xe. Bạn không cần đăng nhập hoặc đặt cọc.',
      'Leave your name and phone number. A dealer will call to confirm pricing and availability. No sign-in or deposit required.',
    ),
    tr('Nhờ đại lý gọi lại', 'Request a callback'),
  ],
  sell: [
    tr('Bán ô tô', 'Sell a car'),
    tr(
      'Cho chúng tôi biết về chiếc xe của bạn. Đại lý sẽ liên hệ để trao đổi về tình trạng xe và giá đề xuất.',
      'Tell us about your car. Our team will contact you to discuss its condition and value.',
    ),
    tr('Gửi yêu cầu định giá', 'Request valuation'),
  ],
  exchange: [
    tr('Đổi ô tô', 'Trade in a car'),
    tr(
      'Chọn xe muốn đổi và cung cấp thông tin xe hiện tại để đại lý tư vấn mức chênh lệch.',
      'Choose your next car and tell us about your current one to estimate the difference.',
    ),
    tr('Gửi yêu cầu đổi xe', 'Send trade-in request'),
  ],
  drive: [
    tr('Đăng ký lái thử', 'Book a test drive'),
    tr(
      'Chọn xe và ngày thuận tiện. Lịch hẹn có hiệu lực sau khi nhân viên xác nhận với bạn.',
      'Choose a car and a date. Your appointment is valid once our team confirms it.',
    ),
    tr('Gửi đăng ký lái thử', 'Request test drive'),
  ],
  consult: [
    tr('Tư vấn chọn xe', 'Car advice'),
    tr(
      'Chia sẻ nhu cầu hoặc ngân sách của bạn để nhận tư vấn từ TPV Auto.',
      'Share your needs or budget with TPV Auto for personalized advice.',
    ),
    tr('Yêu cầu gọi lại', 'Request a call'),
  ],
};

export default function Inquiry({ type }) {
  const { customer, token } = useContext(MyContext);
  const { cars } = useShowroom();
  const [params] = useSearchParams();
  const [targetId, select] = useState(params.get('car') || '');
  const car = cars.find((c) => c._id === targetId);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const [reference, done] = useState('');
  const [title, description, button] = types[type];
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    fail('');
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (values.year) {
      values.year = Number(values.year);
      values.km = Number(values.km);
    }
    setBusy(true);
    try {
      const config = token ? { headers: { Authorization: 'Bearer ' + token } } : {};
      const { data } = await axios.post(
        '/api/customer/inquiries',
        { ...values, type, note: values.note.trim() },
        config,
      );
      done(data.reference.slice(0, 8).toUpperCase());
      window.scrollTo(0, 0);
    } catch (err) {
      fail(
        err.response?.data?.message ||
          tr('Không gửi được yêu cầu. Vui lòng thử lại.', 'Could not send your request. Please retry.'),
      );
    } finally {
      setBusy(false);
    }
  }
  if (reference)
    return (
      <main className="tp-wrap tp-page load-state" role="status">
        <h1>{tr('Đã nhận yêu cầu', 'Request received')}</h1>
        <p>
          {tr('Mã yêu cầu', 'Request ID')} <b>{reference}</b>
          {tr('. Vui lòng chờ đại lý liên hệ để xác nhận.', '. We will contact you to confirm.')}
        </p>
        {token && (
          <p>
            <Link className="text-primary" to="/requests">
              {tr('Theo dõi yêu cầu', 'Track request')}
            </Link>
          </p>
        )}
        <Link className="tp-btn" to="/inventory">
          {tr('Khám phá kho xe', 'Browse inventory')}
        </Link>
      </main>
    );
  return (
    <main className="tp-wrap tp-page tp-inquiry">
      <div>
        <Link to="/">{tr('← Trang chủ', '← Home')}</Link>
        <h1>{title}</h1>
        <p>{description}</p>
        {type === 'buy' && car && (
          <h2>
            {car.name} · {money(car.price)}
          </h2>
        )}
        {type === 'sell' && (
          <Link className="tp-btn" to="/market?post=1">
            {tr('Tự đăng bán xe cũ', 'List a used car')}
          </Link>
        )}
        <img alt={car?.name || ''} src={car ? productImage(car) : '/auto/drive-2.jpg'} />
      </div>
      <form className="tp-form" onSubmit={submit}>
        {type !== 'sell' && (
          <Results>
            <label className="wide">
              {tr('Xe quan tâm', 'Car of interest')}{' '}
              {type === 'consult' ? tr('(không bắt buộc)', '(optional)') : '*'}
              <select
                name="targetId"
                required={type !== 'consult'}
                value={car ? targetId : ''}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">{tr('Chọn mẫu xe', 'Select model')}</option>
                {cars.map((c) => (
                  <option value={c._id} key={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </Results>
        )}
        {(type === 'sell' || type === 'exchange') && (
          <>
            <label className="wide">
              {tr('Xe hiện tại *', 'Current car *')}
              <input
                name="vehicle"
                maxLength={120}
                placeholder={tr('Ví dụ Toyota Vios 1.5G', 'Example Toyota Vios 1.5G')}
                required
              />
            </label>
            <label>
              {tr('Năm sản xuất *', 'Model year *')}
              <input
                name="year"
                type="number"
                min={1950}
                max={Number(today.slice(0, 4)) + 1}
                placeholder="2021"
                required
              />
            </label>
            <label>
              {tr('Số km đã đi *', 'Mileage (km) *')}
              <input name="km" type="number" min="0" max="5000000" placeholder="30000" required />
            </label>
          </>
        )}
        {type === 'drive' && <Slots today={today} />}
        {(type === 'sell' || type === 'exchange') && <Valuation />}
        <label>
          {tr('Họ và tên *', 'Full name *')}
          <input name="name" autoComplete="name" maxLength={80} defaultValue={customer?.name} required />
        </label>
        <label>
          {tr('Số điện thoại *', 'Phone number *')}
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="09xx xxx xxx"
            maxLength={24}
            defaultValue={customer?.phone}
            required
          />
        </label>
        <label className="wide">
          {tr('Ghi chú', 'Notes')}
          <textarea
            name="note"
            defaultValue={
              type === 'consult' && params.get('topic') === 'specs'
                ? tr(
                    'Tôi muốn xác nhận phiên bản, trang bị an toàn, tiện nghi và bảo hành của xe.',
                    'Please confirm the trim, safety features, equipment and warranty for this vehicle.',
                  )
                : ''
            }
            rows={3}
            maxLength={500}
            placeholder={tr(
              'Khu vực, giờ tiện liên hệ hoặc nhu cầu khác',
              'Location, preferred contact time or other needs',
            )}
          />
        </label>
        <small className="wide">
          {tr(
            'Thông tin này được gửi cho TPV Auto để liên hệ về yêu cầu của bạn.',
            'TPV Auto will use these details to follow up on your request.',
          )}
        </small>
        {error && (
          <p role="alert" className="wide text-danger">
            {error}
          </p>
        )}
        <button
          className="tp-btn wide"
          disabled={busy || ((type === 'drive' || type === 'exchange' || type === 'buy') && !car)}
        >
          {busy ? tr('Đang gửi…', 'Sending…') : button}
          <Icon name="arrow" size={18} />
        </button>
      </form>
    </main>
  );
}
