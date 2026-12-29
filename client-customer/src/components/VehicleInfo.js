import { Link } from 'react-router-dom';
import { useState } from 'react';
import { tr, english } from './Display';
import { useData } from './Portal';
import { bodyName, fuelName } from './Showroom';
import money from '../utils/money';
import './vehicle-info.css';

const defaults = [
  ['Trắng', 'White', '#f8f8f6'],
  ['Đen', 'Black', '#202327'],
  ['Bạc', 'Silver', '#bbc2cb'],
  ['Xám', 'Grey', '#6b717c'],
  ['Đỏ', 'Red', '#b71e2f'],
  ['Xanh', 'Blue', '#234b80'],
];
export const colors = (car) =>
  car?.paints?.length ? car.paints : defaults.map(([name, en, hex]) => ({ name, en, hex }));
export function preferred(car) {
  if (!car) return '';
  const choice = sessionStorage.getItem('paint.' + car._id);
  return colors(car).some((p) => p.name === choice) ? choice : '';
}
export const colorLabel = (p) => (english && p.en ? p.en : p.name);
export function Paints({ car, change }) {
  const [name, set] = useState(() => preferred(car));
  const palette = colors(car),
    current = palette.find((p) => p.name === name);
  return (
    <div className="paint-options">
      <div>
        <b>{tr('Màu mong muốn', 'Preferred colour')}</b> ·{' '}
        {current ? colorLabel(current) : tr('Chưa chọn', 'Not selected')}
      </div>
      <div className="swatches">
        {palette.map((p) => (
          <button
            type="button"
            key={p.name}
            title={colorLabel(p)}
            aria-label={colorLabel(p)}
            aria-pressed={name === p.name}
            style={{ '--paint': p.hex }}
            onClick={() => {
              const next = name === p.name ? '' : p.name;
              set(next);
              sessionStorage.setItem('paint.' + car._id, next);
              change(next ? p.photo : null);
            }}
          />
        ))}
      </div>
      <small>
        {current?.photo
          ? tr('Ảnh do đại lý cung cấp.', 'Dealer photo.')
          : tr(
              'Mẫu màu minh họa. Ảnh xe giữ nguyên khi chưa có ảnh đúng màu.',
              'Illustrative swatches. The original image stays visible until a matching photo is available.',
            )}{' '}
        {tr('Đại lý sẽ xác nhận màu còn hàng.', 'The dealer will confirm availability.')}
      </small>
    </div>
  );
}
export function spec(car, key) {
  const value = car[key];
  return value == null || value === '' ? car.reference?.[key] : value;
}
export const fields = [
  ['brand', tr('Hãng xe', 'Brand')],
  ['body', tr('Kiểu dáng', 'Body style'), null, null, (c) => bodyName(c.category?.name)],
  ['seats', tr('Số chỗ', 'Seats'), 'max'],
  ['fuel', tr('Nhiên liệu', 'Fuel'), null, null, (c) => fuelName(c.fuel)],
  ['engine', tr('Động cơ', 'Engine')],
  ['transmission', tr('Hộp số', 'Transmission')],
  ['drivetrain', tr('Dẫn động', 'Drivetrain')],
  ['power', tr('Công suất', 'Power'), 'max', 'hp'],
  ['torque', tr('Mô-men xoắn', 'Torque'), 'max', 'Nm'],
  ['consumption', tr('Tiêu thụ hỗn hợp', 'Combined consumption'), 'min', 'L/100 km'],
  ['dimensions', tr('Dài × rộng × cao', 'Length × width × height'), null, 'mm'],
  ['clearance', tr('Khoảng sáng gầm', 'Ground clearance'), 'max', 'mm'],
  ['trunk', tr('Dung tích cốp', 'Boot capacity'), 'max', 'L'],
  ['year', tr('Năm sản xuất', 'Model year'), 'max'],
  ['km', tr('Quãng đường', 'Mileage'), 'min', 'km'],
  ['origin', tr('Xuất xứ', 'Origin')],
  ['color', tr('Màu xe', 'Colour')],
  [
    'condition',
    tr('Tình trạng', 'Condition'),
    null,
    null,
    (c) =>
      c.condition === 'new' ? tr('Mới', 'New') : c.condition === 'used' ? tr('Đã qua sử dụng', 'Used') : null,
  ],
];
export const valueFor = (car, [key, , , , get]) => (get ? get(car) : spec(car, key));
export function formatSpec(value, unit, key) {
  if (value == null || value === '') return '—';
  return (
    (typeof value === 'number' && key !== 'year'
      ? value.toLocaleString(english ? 'en-US' : 'vi-VN')
      : value) + (unit ? ' ' + unit : '')
  );
}
export function VehicleInfo({ car }) {
  const copy =
    (english ? car.descriptionEn : car.description) ||
    car.reference?.[english ? 'en' : 'vi'] ||
    car.description ||
    car.descriptionEn;
  const rows = fields.filter((field) => valueFor(car, field) != null && valueFor(car, field) !== '');
  return (
    <section id="specs" className="spec-sheet">
      <div className="spec-overview">
        <span className="spec-eyebrow">
          {tr('Tổng quan', 'Overview')} / {car.brand}
        </span>
        <h2>{car.name}</h2>
        <p>
          {copy ||
            [
              car.name,
              bodyName(car.category?.name),
              fuelName(car.fuel),
              car.seats && car.seats + tr(' chỗ', ' seats'),
            ]
              .filter(Boolean)
              .join(' · ')}
        </p>
        {car.reference && (
          <p className="spec-source">
            {tr(
              'Thông số có dấu * theo cấu hình tham khảo của hãng. Vui lòng xác nhận đúng đời xe và phiên bản với đại lý.',
              'Values marked * refer to a representative trim. Confirm the exact model year and version with the dealer.',
            )}{' '}
            <a href={car.reference.source} target="_blank" rel="noreferrer">
              {tr('Xem tài liệu hãng', 'Manufacturer specifications')} ↗
            </a>
          </p>
        )}
        {[
          [tr('Tiện nghi', 'Equipment'), car.equipment],
          [tr('An toàn', 'Safety'), car.safety],
          [tr('Bảo hành', 'Warranty'), car.warranty],
        ].map(
          ([title, body]) =>
            body && (
              <div key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ),
        )}
        {(!car.safety || !car.equipment || !car.warranty) && (
          <aside className="spec-inquiry">
            <h3>{tr('Trước khi quyết định', 'Before you decide')}</h3>
            <ul>
              {!car.equipment && (
                <li>
                  {tr(
                    'Kiểm tra điều hòa, kết nối điện thoại và cách bố trí ghế trên phiên bản thực tế.',
                    'Try the climate controls, phone connectivity and seat layout on the actual trim.',
                  )}
                </li>
              )}
              {!car.safety && (
                <li>
                  {tr(
                    'Đề nghị đại lý xác nhận số túi khí, camera và các tính năng hỗ trợ lái.',
                    'Ask the dealer to confirm airbags, cameras and driver assistance features.',
                  )}
                </li>
              )}
              {!car.warranty && (
                <li>
                  {tr(
                    'Hỏi thời hạn bảo hành còn lại theo cả số năm và số km.',
                    'Confirm remaining warranty coverage in both years and mileage.',
                  )}
                </li>
              )}
            </ul>
            <Link to={'/consult?car=' + car._id + '&topic=specs'}>
              {tr('Nhờ đại lý xác nhận phiên bản', 'Confirm trim with dealer')} →
            </Link>
          </aside>
        )}
      </div>
      <div>
        <h2>{tr('Thông số kỹ thuật', 'Technical specifications')}</h2>
        <dl className="spec-list">
          {rows.map((field) => (
            <div key={field[0]}>
              <dt>{field[1]}</dt>
              <dd>
                {formatSpec(valueFor(car, field), field[3], field[0])}
                {car.reference?.[field[0]] && !car[field[0]] ? ' *' : ''}
              </dd>
            </div>
          ))}
        </dl>
        <details>
          <summary>{tr('Thông tin cần xác nhận', 'Details to confirm')}</summary>
          <p>
            {[
              ...fields.filter((f) => !rows.includes(f)).map((f) => f[1]),
              !car.equipment && tr('Tiện nghi', 'Equipment'),
              !car.safety && tr('An toàn', 'Safety'),
              !car.warranty && tr('Bảo hành', 'Warranty'),
            ]
              .filter(Boolean)
              .join(' · ') || tr('Đã có đủ thông tin.', 'All fields supplied.')}
          </p>
        </details>
      </div>
    </section>
  );
}
export function PriceHistory({ id }) {
  const { data, error, reload } = useData('products/' + id + '/prices');
  const prices = data?.map((p) => p.price) || [];
  const low = Math.min(...prices),
    high = Math.max(...prices);
  const diff = prices.at(-1) - prices[0];
  const date = (p) =>
    p.at
      ? new Date(p.at).toLocaleString(english ? 'en-GB' : 'vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
      : tr('Giá đã ghi nhận', 'Recorded price');
  const point = (n, i) => [
    10 + (580 * i) / Math.max(1, prices.length - 1),
    118 - (100 * (n - low)) / (high - low || 1),
  ];
  return (
    <section id="history" className="price-timeline">
      <div className="tp-heading">
        <h2>{tr('Lịch sử giá niêm yết', 'List price history')}</h2>
        {prices.length > 1 && (
          <b>
            {diff > 0 ? '+' : ''}
            {money(diff)}
          </b>
        )}
      </div>
      {error ? (
        <button onClick={reload}>{tr('Tải lại lịch sử giá', 'Retry price history')}</button>
      ) : !data ? (
        <p>…</p>
      ) : (
        <>
          {prices.length > 1 ? (
            <svg
              viewBox="0 0 600 140"
              role="img"
              aria-label={tr('Biến động giá theo lần cập nhật', 'Price changes by update')}
            >
              {[18, 68, 118].map((y) => (
                <line
                  key={y}
                  x1="10"
                  y1={y}
                  x2="590"
                  y2={y}
                  stroke="currentColor"
                  opacity=".15"
                  strokeDasharray="4 4"
                />
              ))}
              <polyline
                fill="none"
                stroke="var(--orange)"
                strokeWidth="3"
                points={prices.map(point).join(' ')}
              />
              {prices.map((n, i) => (
                <circle key={i} cx={point(n, i)[0]} cy={point(n, i)[1]} fill="var(--orange)" r="4">
                  <title>
                    {date(data[i])} · {money(n)}
                  </title>
                </circle>
              ))}
            </svg>
          ) : (
            <p>
              {tr(
                'Đây là mốc giá đầu tiên. Biểu đồ sẽ xuất hiện khi giá thay đổi.',
                'This is the first recorded price. The chart will appear after a price change.',
              )}
            </p>
          )}
          <ol>
            {data
              .slice()
              .reverse()
              .map((p, i) => (
                <li key={i}>
                  <time>{date(p)}</time>
                  <b>{money(p.price)}</b>
                </li>
              ))}
          </ol>
        </>
      )}
    </section>
  );
}
