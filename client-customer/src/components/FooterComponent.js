import { tr } from './Display';
import { useSite } from './Portal';
import { Link } from 'react-router-dom';
import { Wordmark } from './Showroom';
export default function Footer() {
  const links = useSite().content.filter((c) => ['contact', 'branch'].includes(c.kind));
  return (
    <footer className="tp-footer">
      <div className="tp-wrap">
        <div>
          <Wordmark />
          <p>© {new Date().getFullYear()} TPV Auto</p>
          {links.map((c) => (
            <div key={c._id}>
              <b>{c.title}</b>
              <p>{c.body}</p>
              {c.link && (
                <a href={c.link} target="_blank" rel="noreferrer">
                  {c.kind === 'branch' ? tr('Xem bản đồ', 'View map') : tr('Liên hệ ngay', 'Contact us')}
                </a>
              )}
              {/^[+0-9 ]+$/.test(c.body) && <a href={'tel:' + c.body}>{tr('Gọi ngay', 'Call now')}</a>}
            </div>
          ))}
        </div>
        <div>
          <b>{tr('Khám phá', 'Explore')}</b>
          <Link to="/inventory">{tr('Mua ô tô', 'Buy a car')}</Link>
          <Link to="/parts">{tr('Phụ tùng', 'Parts')}</Link>
          <Link to="/news">{tr('Tin tức & bài viết', 'News & guides')}</Link>
          <Link to="/sell">{tr('Bán ô tô', 'Sell a car')}</Link>
          <Link to="/exchange">{tr('Đổi xe', 'Trade in')}</Link>
        </div>
        <div>
          <b>{tr('Hỗ trợ', 'Support')}</b>
          <Link to="/services">{tr('Sửa chữa & nâng cấp', 'Repairs & upgrades')}</Link>
          <Link to="/drive">{tr('Đăng ký lái thử', 'Book a test drive')}</Link>
          <Link to="/consult">{tr('Tư vấn chọn xe', 'Car advice')}</Link>
          <Link to="/compare">{tr('So sánh xe', 'Compare cars')}</Link>
        </div>
        <div>
          <b>{tr('Tài khoản', 'Account')}</b>
          <Link to="/profile">{tr('Hồ sơ', 'Profile')}</Link>
          <Link to="/orders">{tr('Đơn đặt xe', 'Orders')}</Link>
          <Link to="/saved">{tr('Xe đã lưu', 'Saved cars')}</Link>
        </div>
      </div>
    </footer>
  );
}
