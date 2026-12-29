import { tr } from './Display';
import { createContext, useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import usePreferences from '../utils/usePreferences';

const Context = createContext(null);
export const useShowroom = () => useContext(Context);
export const fuelName = (key) =>
  ({
    Petrol: tr('Xăng', 'Gasoline'),
    Diesel: tr('Dầu', 'Diesel'),
    Electric: tr('Điện', 'Electric'),
    Hybrid: 'Hybrid',
  })[key] || key;
export const bodyName = (key) => (key === 'Pickup' ? tr('Bán tải', 'Pickup') : key);
export const details = (car) =>
  [bodyName(car.category?.name), fuelName(car.fuel), car.seats && car.seats + tr(' chỗ', ' seats')]
    .filter(Boolean)
    .join('  ·  ');

export default function Showroom({ children }) {
  const [cars, setCars] = useState([]);
  const [status, setStatus] = useState('loading');
  const [version, setVersion] = useState(0);
  const { token } = useContext(MyContext);
  const { saved, compare, toggleSave, toggleCompare, error, retry } = usePreferences(token);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const controller = new AbortController();
    setStatus((v) => (v === 'ready' ? 'ready' : 'loading'));
    axios
      .get('/api/customer/catalog', { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw Error();
        if (!controller.signal.aborted) {
          setCars(data);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, [version]);
  useEffect(() => {
    const refresh = () => setVersion((v) => v + 1);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);
  const brands = Array.from(new Set(cars.map((car) => car.brand).filter(Boolean))).sort();
  const active = (ids) => ids.filter((id) => cars.some((car) => car._id === id));
  return (
    <Context.Provider
      value={{
        cars,
        brands,
        status,
        signedIn: !!token,
        retry: () => setVersion((v) => v + 1),
        saved: active(saved),
        toggleSave,
        compare: active(compare),
        toggleCompare,
      }}
    >
      {error && (
        <div className="tp-wrap alert alert-warning my-2" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-sm btn-outline-dark" onClick={retry}>
            {tr('Tải lại', 'Refresh')}
          </button>
        </div>
      )}
      {children}
    </Context.Provider>
  );
}

export function Results({ children }) {
  const { status, retry } = useShowroom();
  if (status === 'error')
    return (
      <p className="load-state" role="alert">
        {tr('Chưa tải được kho xe.', 'Could not load inventory.')}{' '}
        <button onClick={retry}>{tr('Thử lại', 'Retry')}</button>
      </p>
    );
  if (status === 'loading')
    return (
      <p className="load-state" role="status">
        {tr('Đang tải kho xe…', 'Loading inventory…')}
      </p>
    );
  return children;
}

const paths = {
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 1 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
  cart: 'M2 3h3l3 13h11l3-9H6 M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0 M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  swap: 'M3 7h17l-4-4 M21 17H4l4 4',
  menu: 'M3 5h18 M3 12h18 M3 19h18',
  close: 'M5 5l14 14M19 5 5 19',
  chat: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7 9h10m-10 4h6',
  check: 'M4 12l5 5L20 6',
  down: 'M5 9l7 7 7-7',
  car: 'M3 10l3-6h12l3 6 M3 10h18v8H3z M5 18v2m14-2v2M6 14h2m8 0h2',
  phone: 'M6 3h3l2 5-3 2q2 4 6 6l2-3 5 2v3q0 4-5 3Q4 17 3 7q-1-4 3-4z',
};
export function Icon({ name, size = 22, filled }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Wordmark() {
  return (
    <Link className="tp-logo" to="/" aria-label={tr('TPV Auto trang chủ', 'TPV Auto home')}>
      <i>TPV</i>Auto
    </Link>
  );
}
export function Save({ car }) {
  const { saved, toggleSave } = useShowroom();
  const on = saved.includes(car._id);
  return (
    <button
      type="button"
      className="save-car"
      onClick={() => toggleSave(car._id)}
      aria-pressed={on}
      aria-label={(on ? tr('Bỏ lưu ', 'Unsave ') : tr('Lưu ', 'Save ')) + car.name}
    >
      <Icon name="heart" size={20} filled={on} />
    </button>
  );
}
