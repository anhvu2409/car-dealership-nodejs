import VehiclePrice from './VehiclePrice';
import { tr } from './Display';
import { VehicleInfo, PriceHistory } from './VehicleInfo';
import { Gallery, Availability, Fees } from './VehicleExtras';
import { Posts } from './Market';
import axios from 'axios';
import { useContext, useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import MyContext from '../contexts/MyContext';
import { Results, useShowroom, bodyName, fuelName, Icon } from './Showroom';
import VehicleGrid from './VehicleGrid';
import money from '../utils/money';

import estimate from '../utils/estimate';

function Estimator({ price, id }) {
  const [percent, setPercent] = useState('30');
  const [months, setMonths] = useState('60');
  const [rate, setRate] = useState('8');
  const [quote, setQuote] = useState(null);
  const signature = JSON.stringify([id, price, percent, rate, months]);
  const preview = estimate(price, percent, rate, months);
  const valid = !!preview;
  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.post(
          '/api/customer/products/' + id + '/estimate',
          { percent: Number(percent), rate: Number(rate), months: Number(months) },
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) setQuote({ signature, data });
      } catch {
        if (!controller.signal.aborted) setQuote({ signature, error: true });
      }
    }, 240);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [signature, valid, id, percent, rate, months]);
  const current = quote?.signature === signature ? quote : null;
  const values = current?.data || preview;
  return (
    <section className="tp-finance">
      <h2>{tr('Ước tính trả góp', 'Financing estimate')}</h2>
      <div className="tp-filters">
        <label>
          {tr('Trả trước (%)', 'Down payment (%)')}
          <input
            type="number"
            min="0"
            max="100"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
        </label>
        <label>
          {tr('Thời hạn vay', 'Loan term')}
          <select value={months} onChange={(e) => setMonths(e.target.value)}>
            {[12, 24, 36, 48, 60, 72, 84, 96].map((m) => (
              <option key={m} value={m}>
                {m} {tr('tháng', 'months')}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Lãi suất (%/năm)', 'Interest (% per year)')}
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
      </div>
      {values ? (
        <div className="tp-breakdown" aria-live="polite">
          <span>
            {tr('Trả trước', 'Down payment')} <b>{money(values.upfront)}</b>
          </span>
          <span>
            {tr('Khoản vay', 'Loan amount')} <b>{money(values.principal)}</b>
          </span>
          <span>
            {tr('Tổng tiền lãi', 'Total interest')} <b>{money(values.interest)}</b>
          </span>
          <span>
            {tr('Mỗi tháng', 'Monthly payment')} <b>{money(values.monthly)}</b>
          </span>
        </div>
      ) : (
        <p role="alert">{tr('Nhập tỷ lệ từ 0 đến 100%.', 'Enter a percentage between 0 and 100.')}</p>
      )}
      {current?.error && (
        <p role="status">
          {tr(
            'Đang dùng giá trên thiết bị. Chưa xác nhận được giá từ kho xe.',
            'Using the saved price. Current price unavailable.',
          )}
        </p>
      )}
      {current?.data && current.data.price !== price && (
        <p role="status">
          {tr('Giá xe mới trong kho là', 'Latest listed price')} {money(current.data.price)}
          {tr('. Hãy tải lại trang trước khi đặt.', '. Reload before placing your order.')}
        </p>
      )}
      <small>
        {tr(
          'Minh họa với lãi suất cố định và số tiền trả đều hằng tháng, chưa gồm phí và bảo hiểm. Điều kiện thực tế do bên cho vay xác nhận.',
          'Fixed-rate estimate with equal monthly payments, excluding fees and insurance. The lender confirms the actual terms.',
        )}
      </small>
    </section>
  );
}

function Vehicle({ car }) {
  const { addToCart, cartBusy } = useContext(MyContext);
  const { cars, compare, toggleCompare } = useShowroom();
  const [added, setAdded] = useState(false);
  const related = cars
    .filter((c) => c._id !== car._id && (c.category?._id === car.category?._id || c.brand === car.brand))
    .slice(0, 4);
  const checked = compare.includes(car._id);
  return (
    <>
      <p className="tp-crumb">
        <Link to="/">{tr('Trang chủ', 'Home')}</Link> / <Link to="/inventory">{tr('Mua xe', 'Buy')}</Link> /{' '}
        {car.name}
      </p>
      <article className="tp-detail">
        <Gallery car={car} />
        <div>
          <Link to={'/inventory?brand=' + encodeURIComponent(car.brand || '')}>{car.brand}</Link>
          <h1>{car.name}</h1>
          <VehiclePrice car={car} />
          {car.sample && (
            <p>
              {tr(
                'Giá mẫu tham khảo. Liên hệ đại lý để xác nhận giá và tình trạng xe.',
                'Demo price. Contact us to confirm availability and pricing.',
              )}
            </p>
          )}
          <dl>
            {[
              [tr('Kiểu dáng', 'Body style'), bodyName(car.category?.name)],
              [tr('Nhiên liệu', 'Fuel'), fuelName(car.fuel)],
              [tr('Số chỗ', 'Seats'), car.seats],
              [tr('Năm', 'Year'), car.year],
              [tr('Động cơ', 'Engine'), car.engine],
              [tr('Hộp số', 'Transmission'), car.transmission],
              [tr('Dẫn động', 'Drivetrain'), car.drivetrain],
              [tr('Màu', 'Color'), car.color],
              [
                tr('Tình trạng', 'Condition'),
                car.condition
                  ? car.condition === 'used'
                    ? tr('Đã qua sử dụng', 'Used')
                    : tr('Xe mới', 'New')
                  : null,
              ],
              [tr('Quãng đường', 'Mileage'), car.km != null ? car.km.toLocaleString('vi-VN') + ' km' : null],
            ]
              .filter(([, v]) => v)
              .map(([key, v]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{v || '—'}</dd>
                </div>
              ))}
          </dl>
          <Availability car={car} />
          <div className="tp-detail-buttons">
            <Link className="tp-btn" to={'/buy?car=' + car._id}>
              {tr('Liên hệ mua xe', 'Contact dealer')}
            </Link>
            <Link className="tp-btn" to={'/drive?car=' + car._id}>
              {tr('Đăng ký lái thử', 'Book a test drive')}
            </Link>
            <button
              className="tp-btn secondary"
              disabled={cartBusy || car.available === false}
              onClick={() => {
                addToCart(car, 1);
                setAdded(true);
              }}
            >
              <Icon name="cart" size={18} /> {tr('Thêm vào giỏ', 'Add to cart')}
            </button>
          </div>
          {added && (
            <p role="status">
              {tr('Đã thêm xe.', 'Added to cart.')}{' '}
              <Link to="/cart">{tr('Xem giỏ hàng →', 'View cart →')}</Link>
            </p>
          )}
          <div className="tp-row">
            {checked || compare.length < 3 ? (
              <button onClick={() => toggleCompare(car._id)}>
                {checked ? tr('Bỏ so sánh', 'Remove from comparison') : tr('+ So sánh', '+ Compare')}
              </button>
            ) : null}
            {compare.length > 0 && (
              <Link to="/compare">
                {tr('So sánh (', 'Compare (')}
                {compare.length})
              </Link>
            )}
            <Link to={'/exchange?car=' + car._id}>{tr('Đổi xe', 'Trade in')}</Link>
            <Link to={'/consult?car=' + car._id}>{tr('Tư vấn', 'Advice')}</Link>
          </div>
        </div>
      </article>
      <nav className="vehicle-sections" aria-label={tr('Chi tiết xe', 'Car details')}>
        <a href="#specs">{tr('Thông số', 'Specifications')}</a>
        <a href="#history">{tr('Lịch sử giá', 'Price history')}</a>
        <a href="#costs">{tr('Lăn bánh và trả góp', 'Costs and financing')}</a>
        <a href="#reviews">{tr('Đánh giá', 'Reviews')}</a>
      </nav>
      <VehicleInfo car={car} />
      <PriceHistory id={car._id} />
      <div id="costs">
        <Fees price={car.price} />
      </div>
      <Estimator price={car.price} id={car._id} />
      <div id="reviews">
        <Posts product={car._id} />
      </div>
      {!!related.length && (
        <section className="tp-section">
          <h2>{tr('Xe tương tự', 'Similar cars')}</h2>
          <VehicleGrid vehicles={related} />
        </section>
      )}
    </>
  );
}
export default function ProductDetail() {
  const { id } = useParams();
  const { cars } = useShowroom();
  const car = cars.find((c) => c._id === id);
  return (
    <main className="tp-wrap tp-page">
      <Results>
        {car ? (
          <Vehicle key={id} car={car} />
        ) : (
          <p>
            {tr('Xe đã ngừng hiển thị.', 'This vehicle is no longer listed.')}{' '}
            <Link to="/inventory">{tr('Quay lại kho xe', 'Back to inventory')}</Link>
          </p>
        )}
      </Results>
    </main>
  );
}
