import { tr } from './Display';
import VehicleSpin from './VehicleSpin';
import { Paints, preferred } from './VehicleInfo';
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useData, useApi, useSite, errorText } from './Portal';
import { Save, useShowroom } from './Showroom';
import productImage from '../utils/productImage';
import money from '../utils/money';

export function Gallery({ car }) {
  const [index, choose] = useState(() =>
      Math.max(0, (car.gallery || []).indexOf(car.paints?.find((p) => p.name === preferred(car))?.photo) + 1),
    ),
    dialog = useRef();
  const photos = [productImage(car), ...(car.gallery || []).map((id) => '/api/customer/gallery/' + id)];
  return (
    <div>
      <div className="tp-photo">
        <Save car={car} />
        <VehicleSpin car={car} key={car._id} />
        <img src={photos[index]} alt={car.name} />
        <button className="zoom-car" onClick={() => dialog.current.showModal()}>
          {tr('Phóng to ↗', 'Zoom ↗')}
        </button>
      </div>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((src, i) => (
            <button key={src} aria-pressed={index === i} onClick={() => choose(i)}>
              <img src={src} alt={tr('Góc nhìn ', 'View ') + (i + 1)} />
            </button>
          ))}
        </div>
      )}
      <Paints car={car} change={(photo) => choose((car.gallery || []).indexOf(photo) + 1)} />
      <dialog ref={dialog} className="zoom-dialog">
        <img src={photos[index]} alt={car.name} />
        <button onClick={() => dialog.current.close()}>{tr('Đóng ×', 'Close ×')}</button>
      </dialog>
      {car.inspection && (
        <details className="inspection">
          <summary>{tr('Biên bản kiểm tra xe', 'Inspection report')}</summary>
          <p>{car.inspection}</p>
        </details>
      )}
    </div>
  );
}
export function Availability({ car }) {
  const { signedIn } = useShowroom(),
    { activity } = useSite();
  const { reload } = activity,
    api = useApi();
  const stock = useData(car.managed ? 'stock/' + car._id : null, 30000);
  const [message, say] = useState(''),
    [hold, set] = useState(),
    [busy, wait] = useState(false);
  const watching = activity.data?.watch?.includes(car._id);
  useEffect(() => {
    if (signedIn)
      api('activity', 'patch', { action: 'view', product: car._id })
        .then(reload)
        .catch(() => say(tr('Chưa lưu được lịch sử xem.', 'Could not save browsing history.')));
  }, [signedIn, api, car._id, reload]);
  async function watch() {
    try {
      await api('activity', 'patch', { action: watching ? 'unwatch' : 'watch', product: car._id });
      reload();
      say('');
    } catch (e) {
      say(errorText(e));
    }
  }
  async function reserve(e) {
    e.preventDefault();
    wait(true);
    try {
      set(await api('holds', 'post', { product: car._id, method: e.currentTarget.elements.method.value }));
      stock.reload();
      say('');
    } catch (e) {
      say(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="hub inset">
      {signedIn ? (
        <button disabled={!activity.data} onClick={watch}>
          {watching
            ? tr('✓ Đang theo dõi giá · Bỏ theo dõi', '✓ Price alert on · Unsubscribe')
            : tr('Nhận thông báo giảm giá', 'Notify me of price drops')}
        </button>
      ) : (
        <Link to="/login">
          {tr('Đăng nhập để theo dõi giá và giữ xe', 'Sign in for price alerts and reservations')}
        </Link>
      )}
      {stock.data && !hold && (
        <p>
          {stock.data.count
            ? tr('Còn ', 'Currently ') + stock.data.count + tr(' xe trống', ' available')
            : tr('Hiện không còn xe trống', 'Currently unavailable')}
        </p>
      )}
      {signedIn && !hold && stock.data?.methods.length > 0 && (
        <details>
          <summary>
            {tr('Giữ xe 15 phút · Cọc', 'Reserve for 15 min · Deposit')} {money(stock.data.amount)}
          </summary>
          <form onSubmit={reserve}>
            <select name="method" aria-label={tr('Hình thức cọc', 'Deposit method')}>
              {stock.data.methods.map((m) => (
                <option key={m} value={m}>
                  {m === 'desk' ? tr('Tại quầy', 'At dealership') : m + tr(' · thử nghiệm', ' · test')}
                </option>
              ))}
            </select>
            <small>
              {tr(
                'Giữ một xe riêng tại đại lý. Không cần đặt thêm qua giỏ hàng.',
                'Reserve one vehicle at the dealership. No additional cart order needed.',
              )}
            </small>
            <button className="tp-btn" disabled={busy}>
              {tr('Xác nhận giữ xe', 'Confirm reservation')}
            </button>
          </form>
        </details>
      )}
      {hold && (
        <div className="notice">
          <b>
            {tr('Đã giữ xe đến', 'Reserved until')} {new Date(hold.until).toLocaleTimeString('vi-VN')}
          </b>
          {hold.url ? (
            <>
              <img src={hold.qr} alt={tr('QR mở trang thử nghiệm', 'Test payment QR code')} />
              <a href={hold.url}>{tr('Thanh toán thử nghiệm', 'Test payment')}</a>
            </>
          ) : (
            <p>
              {tr('Mã tại quầy', 'Dealership code')} {hold._id}
            </p>
          )}
          <Link to="/profile">{tr('Kiểm tra trạng thái hoặc hủy', 'Check status or cancel')}</Link>
        </div>
      )}
      <span role="status">{message || stock.error}</span>
    </div>
  );
}
export function Fees({ price }) {
  const { content } = useSite();
  const fees = content.filter((c) => c.kind === 'fees');
  const [rate, setRate] = useState(''),
    [fixed, setFixed] = useState('');
  const valid = rate !== '' && fixed !== '' && +rate >= 0 && +rate <= 100 && +fixed >= 0;
  return (
    <section className="tp-finance">
      <h2>{tr('Dự tính chi phí lăn bánh', 'On-road cost estimate')}</h2>
      <div className="tp-filters">
        {fees.length > 0 && (
          <label>
            {tr('Khu vực', 'Region')}
            <select
              defaultValue=""
              onChange={(e) => {
                const [r, f] = e.target.value.split(',');
                setRate(r);
                setFixed(f || '');
              }}
            >
              <option value="">{tr('Tự nhập', 'Custom')}</option>
              {fees.map((c) => (
                <option key={c._id} value={c.body}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {tr('Trước bạ (%)', 'Registration (%)')}
          <input
            type="number"
            value={rate}
            min="0"
            max="100"
            step="0.1"
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
        <label>
          {tr('Phí khác và bảo hiểm (đồng)', 'Other fees and insurance (VND)')}
          <input type="number" min="0" value={fixed} onChange={(e) => setFixed(e.target.value)} />
        </label>
      </div>
      <p>
        {valid
          ? tr('Tạm tính ', 'Subtotal ') + money(Math.round(price * (1 + rate / 100) + Number(fixed)))
          : tr('Nhập tỷ lệ và tổng phí để tính.', 'Enter the rate and total fees to calculate.')}
      </p>
      <small>
        {tr(
          'Minh họa theo giá niêm yết và thông tin nhập, cần xác nhận với đại lý.',
          'Estimate based on list price and your inputs. Confirm with the dealer.',
        )}
      </small>
    </section>
  );
}
export function Slots({ today, service = false }) {
  const [date, set] = useState(''),
    [branch, select] = useState('');
  const { data, error, reload } = useData(
    date ? 'slots?date=' + date + '&branch=' + encodeURIComponent(branch) + (service ? '&type=service' : '') : null,
  );
  return (
    <>
      <label className="wide">
        {service ? tr('Ngày đến xưởng *', 'Workshop date *') : tr('Ngày muốn lái thử *', 'Preferred test drive date *')}
        <input name="preferredDate" type="date" min={today} onChange={(e) => set(e.target.value)} required />
      </label>
      <label>
        {tr('Chi nhánh', 'Branch')}
        <select required name="branch" value={data?.branch || ''} onChange={(e) => select(e.target.value)}>
          <option value="">{tr('Chọn ngày trước', 'Choose a date first')}</option>
          {data?.branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>
      <label>
        {tr('Giờ hẹn', 'Time slot')}
        <select key={date + branch} required name="slot">
          <option value="">
            {data && !data.slots.length
              ? tr('Hết chỗ, chọn ngày khác', 'Fully booked, choose another date')
              : tr('Chọn giờ', 'Choose time')}
          </option>
          {data?.slots.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {date && (
        <button className="wide" type="button" onClick={reload}>
          {error} {tr('Cập nhật khung giờ', 'Refresh slots')}
        </button>
      )}
    </>
  );
}
export function Valuation() {
  const [price, set] = useState(''),
    [rate, change] = useState(10),
    [years, age] = useState(3);
  return (
    <details className="wide inspection">
      <summary>{tr('Ước tính giá xe cũ', 'Used car valuation')}</summary>
      <label>
        {tr('Giá xe khi mua (đồng)', 'Purchase price (VND)')}
        <input type="number" min="0" value={price} onChange={(e) => set(e.target.value)} />
      </label>
      <label>
        {tr('Số năm sử dụng', 'Years of use')}
        <input type="number" min="0" max="100" value={years} onChange={(e) => age(e.target.value)} />
      </label>
      <label>
        {tr('Khấu hao giả định mỗi năm (%)', 'Assumed annual depreciation (%)')}
        <input type="number" min="0" max="100" value={rate} onChange={(e) => change(e.target.value)} />
      </label>
      {price > 0 && rate >= 0 && rate <= 100 && years >= 0 && (
        <b>{money(Math.round(price * Math.pow(1 - rate / 100, years)))}</b>
      )}
      <p>
        {tr(
          'Minh họa theo khấu hao bạn chọn. Giá thu mua còn phụ thuộc tình trạng thực tế và số km.',
          'Estimated using your depreciation rate. Actual offers depend on mileage and condition.',
        )}
      </p>
    </details>
  );
}
