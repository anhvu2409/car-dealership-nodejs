import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useData, useApi, useSite, errorText } from './Portal';
import { Save, useShowroom } from './Showroom';
import productImage from '../utils/productImage';
import money from '../utils/money';

export function Gallery({ car }) {
  const [index, choose] = useState(0),
    dialog = useRef();
  const photos = [productImage(car), ...(car.gallery || []).map((id) => '/api/customer/gallery/' + id)];
  return (
    <div>
      <div className="tp-photo">
        <Save car={car} />
        <img src={photos[index]} alt={car.name} />
        <button className="zoom-car" onClick={() => dialog.current.showModal()}>
          Phóng to ↗
        </button>
      </div>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((src, i) => (
            <button key={src} aria-pressed={index === i} onClick={() => choose(i)}>
              <img src={src} alt={'Góc nhìn ' + (i + 1)} />
            </button>
          ))}
        </div>
      )}
      <dialog ref={dialog} className="zoom-dialog">
        <img src={photos[index]} alt={car.name} />
        <button onClick={() => dialog.current.close()}>Đóng ×</button>
      </dialog>
      {car.inspection && (
        <details className="inspection">
          <summary>Biên bản kiểm tra xe</summary>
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
        .catch(() => say('Chưa lưu được lịch sử xem.'));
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
          {watching ? '✓ Đang theo dõi giá · Bỏ theo dõi' : 'Nhận thông báo giảm giá'}
        </button>
      ) : (
        <Link to="/login">Đăng nhập để theo dõi giá và giữ xe</Link>
      )}
      {stock.data && !hold && (
        <p>{stock.data.count ? 'Còn ' + stock.data.count + ' xe trống' : 'Hiện không còn xe trống'}</p>
      )}
      {signedIn && !hold && stock.data?.methods.length > 0 && (
        <details>
          <summary>Giữ xe 15 phút · Cọc {money(stock.data.amount)}</summary>
          <form onSubmit={reserve}>
            <select name="method" aria-label="Hình thức cọc">
              {stock.data.methods.map((m) => (
                <option key={m} value={m}>
                  {m === 'desk' ? 'Tại quầy' : m + ' · thử nghiệm'}
                </option>
              ))}
            </select>
            <small>Giữ một xe riêng tại đại lý. Không cần đặt thêm qua giỏ hàng.</small>
            <button className="tp-btn" disabled={busy}>
              Xác nhận giữ xe
            </button>
          </form>
        </details>
      )}
      {hold && (
        <div className="notice">
          <b>Đã giữ xe đến {new Date(hold.until).toLocaleTimeString('vi-VN')}</b>
          {hold.url ? (
            <>
              <img src={hold.qr} alt="QR mở trang thử nghiệm" />
              <a href={hold.url}>Thanh toán thử nghiệm</a>
            </>
          ) : (
            <p>Mã tại quầy {hold._id}</p>
          )}
          <Link to="/profile">Kiểm tra trạng thái hoặc hủy</Link>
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
      <h2>Dự tính chi phí lăn bánh</h2>
      <div className="tp-filters">
        {fees.length > 0 && (
          <label>
            Khu vực
            <select
              defaultValue=""
              onChange={(e) => {
                const [r, f] = e.target.value.split(',');
                setRate(r);
                setFixed(f || '');
              }}
            >
              <option value="">Tự nhập</option>
              {fees.map((c) => (
                <option key={c._id} value={c.body}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Trước bạ (%)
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
          Phí khác và bảo hiểm (đồng)
          <input type="number" min="0" value={fixed} onChange={(e) => setFixed(e.target.value)} />
        </label>
      </div>
      <p>
        {valid
          ? 'Tạm tính ' + money(Math.round(price * (1 + rate / 100) + Number(fixed)))
          : 'Nhập tỷ lệ và tổng phí để tính.'}
      </p>
      <small>Minh họa theo giá niêm yết và thông tin nhập, cần xác nhận với đại lý.</small>
    </section>
  );
}
export function Slots({ today }) {
  const [date, set] = useState(''),
    [branch, select] = useState('');
  const { data, error, reload } = useData(
    date ? 'slots?date=' + date + '&branch=' + encodeURIComponent(branch) : null,
  );
  return (
    <>
      <label className="wide">
        Ngày muốn lái thử *
        <input name="preferredDate" type="date" min={today} onChange={(e) => set(e.target.value)} required />
      </label>
      <label>
        Chi nhánh
        <select required name="branch" value={data?.branch || ''} onChange={(e) => select(e.target.value)}>
          <option value="">Chọn ngày trước</option>
          {data?.branches.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>
      <label>
        Giờ hẹn
        <select key={date + branch} required name="slot">
          <option value="">{data && !data.slots.length ? 'Hết chỗ, chọn ngày khác' : 'Chọn giờ'}</option>
          {data?.slots.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {date && (
        <button className="wide" type="button" onClick={reload}>
          {error} Cập nhật khung giờ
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
      <summary>Ước tính giá xe cũ</summary>
      <label>
        Giá xe khi mua (đồng)
        <input type="number" min="0" value={price} onChange={(e) => set(e.target.value)} />
      </label>
      <label>
        Số năm sử dụng
        <input type="number" min="0" max="100" value={years} onChange={(e) => age(e.target.value)} />
      </label>
      <label>
        Khấu hao giả định mỗi năm (%)
        <input type="number" min="0" max="100" value={rate} onChange={(e) => change(e.target.value)} />
      </label>
      {price > 0 && rate >= 0 && rate <= 100 && years >= 0 && (
        <b>{money(Math.round(price * Math.pow(1 - rate / 100, years)))}</b>
      )}
      <p>Minh họa theo khấu hao bạn chọn. Giá thu mua còn phụ thuộc tình trạng thực tế và số km.</p>
    </details>
  );
}
