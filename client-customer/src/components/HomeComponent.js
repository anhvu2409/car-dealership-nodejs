import { WhyTPV, CustomerReviews } from './HomeTrust';
import { tr } from './Display';
import { useSite } from './Portal';
import { Discovery, Brands } from './Discovery';
import { WorkshopLinks, LatestArticles } from './Workshop';
import useInventory from '../utils/useInventory';
import axios from 'axios';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, Results, useShowroom } from './Showroom';
import VehicleGrid from './VehicleGrid';
import money from '../utils/money';

const defaults = [
  [
    tr('Mua xe ưng ý,', 'Find your car,'),
    tr('vững tay lái', 'drive with confidence'),
    tr('Chọn xe theo hãng, giá và số chỗ ngồi.', 'Explore by brand, price and seating capacity.'),
    tr('Khám phá kho xe', 'Browse inventory'),
    '/inventory',
  ],
  [
    tr('Đến lượt bạn', 'Your turn'),
    tr('cầm lái', 'behind the wheel'),
    tr('Chọn mẫu xe và ngày bạn muốn trải nghiệm.', 'Choose a car and a date for your test drive.'),
    tr('Đăng ký lái thử', 'Book a test drive'),
    '/drive',
  ],
  [
    tr('Đổi xe cũ,', 'Trade your car'),
    tr('đón xe mới', 'for a new one'),
    tr(
      'Gửi thông tin xe đang đi và chọn mẫu xe bạn muốn đổi.',
      'Tell us about your current car and pick your next one.',
    ),
    tr('Yêu cầu đổi xe', 'Request a trade-in'),
    '/exchange',
  ],
];
function Banner() {
  const slides = [
    ...defaults,
    ...useSite()
      .content.filter((c) => c.kind === 'banner')
      .map((c) => [
        c.title,
        '',
        c.body,
        tr('Xem thêm', 'More'),
        c.link || '/inventory',
        c.image || '/auto/drive-0.jpg',
      ]),
  ];
  const [index, set] = useState(0);
  const [paused, pause] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clock = setInterval(() => set((i) => (i + 1) % slides.length), 8500);
    return () => clearInterval(clock);
  }, [paused, slides.length]);
  const [first, second, sub, action, path] = slides[index];
  return (
    <section
      className="tp-banner"
      aria-label={tr('Dịch vụ TPV Auto', 'TPV Auto services')}
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)}
    >
      {slides.map((s, i) => (
        <img
          key={i}
          src={s[5] || '/auto/drive-' + i + '.jpg'}
          className={index === i ? 'visible-slide' : ''}
          alt=""
          fetchPriority={i === 0 ? 'high' : 'low'}
        />
      ))}
      <div className="tp-copy tp-wrap">
        <h1>
          {first}
          <br />
          <span>{second}</span>
        </h1>
        <p>{sub}</p>
        <Link className="tp-btn" to={path}>
          {action}
          <Icon name="arrow" size={18} />
        </Link>
      </div>
      <div className="slide-dots">
        {slides.map((s, i) => (
          <button
            key={i}
            aria-label={s[3]}
            aria-pressed={index === i}
            onClick={() => {
              set(i);
              pause(true);
            }}
          />
        ))}
      </div>
    </section>
  );
}
function Finder() {
  const logos = useSite().content.filter((c) => c.kind === 'brand' && c.image);
  const [value, change] = useState('');
  const [focused, focus] = useState(false);
  const { brands } = useShowroom();
  const navigate = useNavigate();
  const q = value.trim();
  const { products: suggestions } = useInventory('q=' + encodeURIComponent(q) + '&limit=5', !!q && focused);
  return (
    <section className="tp-finder" aria-label={tr('Tìm kiếm xe', 'Search vehicles')}>
      <form
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) focus(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          navigate(q ? '/inventory?q=' + encodeURIComponent(q) : '/inventory');
        }}
      >
        <Icon name="search" />
        <input
          aria-label={tr('Tìm kiếm ô tô', 'Search cars')}
          placeholder={tr(
            'Tìm kiếm theo tên xe, hãng hoặc kiểu dáng',
            'Search by model, brand or body style',
          )}
          type="search"
          value={value}
          onChange={(e) => {
            change(e.target.value);
            focus(true);
          }}
          onFocus={() => focus(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') focus(false);
          }}
        />
        <button type="submit">
          {tr('Tìm xe', 'Find cars')} <Icon name="arrow" size={17} />
        </button>
        {suggestions.length > 0 && (
          <div className="tp-suggestions">
            {suggestions.map((car) => (
              <Link key={car._id} to={'/product/' + car._id}>
                {car.name}
                <span>{money(car.price)}</span>
              </Link>
            ))}
          </div>
        )}
      </form>
      <div className="tp-brands">
        {brands.map((brand) => (
          <Link key={brand} to={'/inventory?brand=' + encodeURIComponent(brand)}>
            {logos.some((c) => c.title === brand) ? (
              <img alt="" src={logos.find((c) => c.title === brand).image} />
            ) : (
              ['Toyota', 'Honda', 'Mazda', 'Bentley'].includes(brand) && (
                <img src={'/auto/' + brand.toLowerCase() + '.svg'} alt="" />
              )
            )}
            {brand}
          </Link>
        ))}
        <Link className="all-brands" to="/inventory">
          {tr('Xem tất cả', 'View all')} <Icon name="arrow" size={17} />
        </Link>
      </div>
    </section>
  );
}
const actions = [
  [
    tr('Mua ô tô', 'Buy a car'),
    'car',
    tr('Tìm xe theo ngân sách', 'Search by budget'),
    tr('So sánh đến 3 mẫu xe', 'Compare up to 3 models'),
    '/inventory',
  ],
  [
    tr('Bán ô tô', 'Sell a car'),
    'check',
    tr('Gửi thông tin xe đang sử dụng', 'Tell us about your car'),
    tr('Yêu cầu đại lý định giá', 'Request a valuation'),
    '/sell',
  ],
  [
    tr('Trao đổi ô tô', 'Trade in a car'),
    'swap',
    tr('Chọn mẫu xe muốn đổi', 'Choose your next car'),
    tr('Trao đổi mức chênh lệch', 'Discuss the price difference'),
    '/exchange',
  ],
];
export default function Home() {
  const { cars } = useShowroom();
  const [popular, setPopular] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get('/api/customer/products/hot', { signal: controller.signal })
      .then(({ data }) => {
        if (Array.isArray(data)) setPopular(data);
      })
      .catch(() => {
        /* The main catalog remains available. */
      });
    return () => controller.abort();
  }, []);
  return (
    <main className="tp-home">
      <Banner />
      <div className="tp-wrap">
        <Finder />
        <div className="tp-services">
          {actions.map(([title, icon, line1, line2, path]) => (
            <Link key={path} to={path}>
              <h2>
                {title}
                <Icon name={icon} size={26} />
              </h2>
              <span>
                <Icon name="check" size={16} />
                {line1}
              </span>
              <span>
                <Icon name="check" size={16} />
                {line2}
              </span>
              <b>
                {tr('Tìm hiểu thêm', 'Learn more')} <Icon name="arrow" size={16} />
              </b>
            </Link>
          ))}
        </div>
        <section className="tp-section">
          <div className="tp-heading">
            <h2>{tr('Xe mới về', 'New arrivals')}</h2>
            <Link to="/inventory">
              {tr('Xem tất cả', 'View all')} <Icon name="arrow" size={18} />
            </Link>
          </div>
          <Results>
            {cars.length ? (
              <VehicleGrid vehicles={cars.slice(0, 8)} />
            ) : (
              <p>{tr('Kho xe đang được cập nhật.', 'We are updating our inventory.')}</p>
            )}
          </Results>
        </section>
        {!!popular.length && (
          <section className="tp-section">
            <h2>{tr('Xe được đặt nhiều', 'Popular orders')}</h2>
            <VehicleGrid vehicles={popular} />
          </section>
        )}
        <WorkshopLinks />
        <WhyTPV />
        <Discovery />
        <Brands />
        <LatestArticles />
        <CustomerReviews />
        <section className="tp-faq">
          <h2>{tr('Câu hỏi thường gặp', 'Frequently asked questions')}</h2>
          <details>
            <summary>{tr('Làm sao để lái thử xe?', 'How can I test drive a car?')}</summary>
            <p>
              {tr(
                'Chọn xe trong kho, nhấn “Đăng ký lái thử” và gửi ngày mong muốn. Nhân viên sẽ liên hệ xác nhận trước khi bạn đến.',
                'Select a car, click “Book a test drive” and choose a date. Our team will confirm your appointment.',
              )}
            </p>
          </details>
          <details>
            <summary>
              {tr('Giá hiển thị có phải giá lăn bánh?', 'Does the price include registration costs?')}
            </summary>
            <p>
              {tr(
                'Giá mẫu chỉ để tham khảo. Hãy yêu cầu tư vấn để xác nhận tình trạng xe, thuế và chi phí đăng ký tại địa phương.',
                'Demo prices are estimates. Contact us to confirm availability, taxes and local registration costs.',
              )}
            </p>
          </details>
          <details>
            <summary>{tr('Tôi cần chuẩn bị gì khi đổi xe?', 'What do I need for a trade-in?')}</summary>
            <p>
              {tr(
                'Cho biết tên xe, năm sản xuất, số km đã đi và mẫu xe muốn đổi. Đại lý cần xem tình trạng thực tế trước khi báo giá.',
                'Tell us the model, year, mileage and your preferred replacement. A final quote requires an inspection.',
              )}
            </p>
          </details>
        </section>
      </div>
    </main>
  );
}
