import Display, { tr } from './Display';
import { useSite } from './Portal';
import { useState, useContext, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import MyContext from '../contexts/MyContext';
import { Icon, Wordmark, useShowroom } from './Showroom';

export default function Menu() {
  const { token, customer, mycart, setToken } = useContext(MyContext);
  const unread = useSite().activity?.data?.notices.filter((n) => !n.read).length;
  const { saved, compare } = useShowroom();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
    setMore(false);
  }, [location]);
  const qty = mycart.reduce((sum, x) => sum + x.quantity, 0);
  return (
    <header
      className="tp-header"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setMore(false);
          setOpen(false);
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setMore(false);
          setOpen(false);
        }
      }}
    >
      <div className="tp-bar">
        <button
          className="tp-menu-toggle"
          aria-label={tr('Danh mục', 'Categories')}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <Wordmark />
        <nav className={'tp-nav' + (open ? ' opened' : '')} aria-label={tr('Điều hướng', 'Navigation')}>
          <Link to="/inventory">{tr('Mua xe', 'Buy')}</Link>
          <Link to="/market">{tr('Mua xe cũ', 'Used cars')}</Link>
          <Link className="ws-compact" to="/sell">{tr('Bán xe', 'Sell')}</Link>
          <Link className="ws-collapse" to="/exchange">{tr('Trao đổi', 'Trade in')}</Link>
          <Link to="/parts">{tr('Phụ tùng', 'Parts')}</Link>
          <Link to="/services">{tr('Dịch vụ', 'Services')}</Link>
          <Link className="ws-compact" to="/news">{tr('Tin tức', 'News')}</Link>
          <Link className="mobile-auth" to={token ? '/profile' : '/login'}>
            {token ? tr('Tài khoản', 'Profile') : tr('Đăng nhập', 'Sign in')}
          </Link>
          <div className="tp-more">
            <button onClick={() => setMore(!more)} aria-expanded={more}>
              {tr('Thêm', 'More')} <Icon name="down" size={15} />
            </button>
            {more && (
              <div className="tp-pop">
                <Link className="ws-overflow ws-compact" to="/sell">{tr('Bán xe', 'Sell')}</Link>
                <Link className="ws-overflow ws-collapse" to="/exchange">{tr('Trao đổi', 'Trade in')}</Link>
                <Link className="ws-overflow ws-compact" to="/news">{tr('Tin tức', 'News')}</Link>
                <Link to="/market?post=1">{tr('Đăng bán xe cũ', 'List a used car')}</Link>
                <Link to="/chat">{tr('Chat trực tuyến', 'Live chat')}</Link>
                <Link to="/drive">{tr('Đăng ký lái thử', 'Book a test drive')}</Link>
                <Link to="/compare">
                  {tr('So sánh (', 'Compare (')}
                  {compare.length})
                </Link>
                <Link to="/consult">{tr('Yêu cầu tư vấn', 'Request advice')}</Link>
                {token ? (
                  <>
                    <Link to="/profile">
                      {tr('Hồ sơ · Thông báo', 'Profile · Notifications')} {unread || ''}
                    </Link>
                    <Link to="/requests">{tr('Yêu cầu của tôi', 'My requests')}</Link>
                    <Link to="/orders">{tr('Đơn đặt xe', 'Orders')}</Link>
                    <Link to="/" onClick={() => setToken('')}>
                      {tr('Đăng xuất', 'Sign out')}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register">{tr('Đăng ký tài khoản', 'Create account')}</Link>
                    <Link to="/activate">{tr('Kích hoạt tài khoản', 'Activate account')}</Link>
                  </>
                )}
              </div>
            )}
          </div>
        </nav>
        <div className="tp-actions">
          <Display />
          <Link to="/consult" className="tp-call">
            <Icon name="phone" size={19} /> {tr('Tư vấn', 'Advice')}
          </Link>
          <Link to="/saved" aria-label={tr('Xe đã lưu ', 'Saved cars ') + saved.length}>
            <Icon name="heart" />
            {saved.length > 0 && <b>{saved.length}</b>}
          </Link>
          <Link to="/cart" aria-label={tr('Giỏ hàng ', 'Cart ') + qty}>
            <Icon name="cart" />
            {qty > 0 && <b>{qty}</b>}
          </Link>
          <Link className="tp-btn" to={token ? '/profile' : '/login'}>
            {token ? customer?.username || tr('Tài khoản', 'Account') : tr('Đăng nhập', 'Sign in')}
          </Link>
        </div>
      </div>
    </header>
  );
}
