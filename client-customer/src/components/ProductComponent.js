import { tr } from './Display';
import useInventory from '../utils/useInventory';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import VehicleGrid from './VehicleGrid';
import { useShowroom, Results, fuelName, bodyName, Icon } from './Showroom';

export default function Product({ onlySaved = false }) {
  const { cars, brands, saved, signedIn } = useShowroom();
  const { cid, keyword } = useParams();
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === 'q' || key === 'max' });
    if (key === 'page') window.scrollTo(0, 0);
  };
  const query = new URLSearchParams();
  for (const key of [
    'q',
    'body',
    'brand',
    'fuel',
    'seats',
    'max',
    'sort',
    'page',
    'condition',
    'year',
    'transmission',
  ]) {
    if (get(key)) query.set(key, get(key));
  }
  if (cid) query.set('cid', cid);
  if (keyword) query.set('keyword', keyword);
  if (onlySaved) query.set('ids', saved.join(','));
  const { products, total, page, pages, loading, error, retry } = useInventory(query.toString());
  const categoryName = cars.find((c) => c.category?._id === cid)?.category?.name;
  const unique = (fn) =>
    Array.from(new Set(cars.map(fn).filter(Boolean))).sort((a, b) =>
      String(a).localeCompare(String(b), 'vi', { numeric: true }),
    );
  const field = (key, label, options, format = (v) => v) => (
    <label>
      {label}
      <select value={get(key)} onChange={(e) => update(key, e.target.value)}>
        <option value="">{tr('Tất cả', 'All')}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {format(o)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <main className="tp-wrap tp-page">
      <p className="tp-crumb">
        <Link to="/">{tr('Trang chủ', 'Home')}</Link> / {onlySaved ? tr('Yêu thích', 'Favorites') : 'Mua xe'}
      </p>
      <div className="tp-heading">
        <h1>
          {onlySaved
            ? tr('Xe đã lưu', 'Saved cars')
            : cid
              ? bodyName(categoryName) || 'Kho xe'
              : keyword
                ? tr('Tìm kiếm “', 'Search “') + keyword + '”'
                : tr('Mua ô tô', 'Buy a car')}
        </h1>
        <Link to="/compare">
          <Icon name="swap" size={17} /> {tr('So sánh xe', 'Compare cars')}
        </Link>
      </div>
      {onlySaved && !signedIn && (
        <p>
          {tr(
            'Đăng nhập để đồng bộ xe đã lưu trên các thiết bị.',
            'Sign in to sync saved cars across devices.',
          )}
        </p>
      )}
      <div className="tp-filters">
        <label className="wide">
          {tr('Tìm xe', 'Find cars')}
          <input
            type="search"
            value={get('q')}
            placeholder={tr('Tên xe hoặc hãng xe', 'Model or brand')}
            onChange={(e) => update('q', e.target.value)}
          />
        </label>
        {field('brand', tr('Hãng xe', 'Brands'), brands)}
        {field(
          'body',
          tr('Kiểu dáng', 'Body style'),
          unique((c) => c.category?.name),
          bodyName,
        )}
        {field(
          'fuel',
          tr('Nhiên liệu', 'Fuel'),
          unique((c) => c.fuel),
          fuelName,
        )}
        {field(
          'seats',
          tr('Chỗ ngồi', 'Seats'),
          unique((c) => c.seats),
          (v) => v + tr(' chỗ', ' seats'),
        )}
        {cars.some((c) => c.condition) &&
          field('condition', tr('Tình trạng', 'Condition'), ['new', 'used'], (v) =>
            v === 'used' ? tr('Xe đã qua sử dụng', 'Used cars') : tr('Xe mới', 'New cars'),
          )}
        {cars.some((c) => c.year) &&
          field(
            'year',
            tr('Năm sản xuất', 'Model year'),
            unique((c) => c.year),
          )}
        {cars.some((c) => c.transmission) &&
          field(
            'transmission',
            tr('Hộp số', 'Transmission'),
            unique((c) => c.transmission),
          )}
        <label>
          {tr('Giá tối đa (₫)', 'Max price (₫)')}
          <input
            type="number"
            placeholder={tr('Không giới hạn', 'Any')}
            min="0"
            value={get('max')}
            onChange={(e) => update('max', e.target.value)}
          />
        </label>
      </div>
      <Results>
        <div className="tp-row">
          <b>{loading ? tr('Đang tìm…', 'Searching…') : total + tr(' xe', ' cars')}</b>
          <Link to={onlySaved ? '/saved' : '/inventory'}>{tr('Xóa bộ lọc', 'Reset filters')}</Link>
          <select
            aria-label={tr('Sắp xếp', 'Sort by')}
            value={get('sort')}
            onChange={(e) => update('sort', e.target.value)}
          >
            <option value="">{tr('Mới nhất', 'Newest')}</option>
            <option value="low">{tr('Giá tăng dần', 'Lowest price')}</option>
            <option value="high">{tr('Giá giảm dần', 'Highest price')}</option>
          </select>
        </div>
        {error ? (
          <p role="alert">
            {error}{' '}
            <button className="btn btn-link" onClick={retry}>
              {tr('Thử lại', 'Retry')}
            </button>
          </p>
        ) : loading ? (
          <p role="status">{tr('Đang tải kết quả…', 'Loading results…')}</p>
        ) : products.length ? (
          <VehicleGrid vehicles={products} />
        ) : (
          <div className="load-state">
            <p>
              {onlySaved && !saved.length
                ? tr(
                    'Nhấn biểu tượng trái tim trên mẫu xe bạn muốn lưu.',
                    'Tap the heart on a car to save it.',
                  )
                : tr('Chưa có xe phù hợp. Thử bỏ bớt bộ lọc.', 'No matches. Try removing some filters.')}
            </p>
            <Link className="tp-btn" to="/inventory">
              {tr('Xem tất cả xe', 'View all cars')}
            </Link>
          </div>
        )}
        {pages > 1 && (
          <nav aria-label={tr('Trang kết quả', 'Results page')} className="tp-pages">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                aria-current={i + 1 === page ? 'page' : undefined}
                onClick={() => update('page', String(i + 1))}
              >
                {i + 1}
              </button>
            ))}
          </nav>
        )}
      </Results>
    </main>
  );
}
