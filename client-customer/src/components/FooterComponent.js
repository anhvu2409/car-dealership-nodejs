import {useSite} from './Portal';
import {Link} from 'react-router-dom';
import {Wordmark} from './Showroom';
export default function Footer() {
  const links=useSite().content.filter(c=>['contact','branch'].includes(c.kind));
  return <footer className="tp-footer">
    <div className="tp-wrap">
      <div><Wordmark/><p>© {new Date().getFullYear()} TPV Auto</p>
        {links.map(c=><div key={c._id}><b>{c.title}</b><p>{c.body}</p>{c.link&&<a href={c.link} target="_blank" rel="noreferrer">{c.kind==='branch'?'Xem bản đồ':'Liên hệ ngay'}</a>}{/^[+0-9 ]+$/.test(c.body)&&<a href={'tel:'+c.body}>Gọi ngay</a>}</div>)}</div>
      <div><b>Khám phá</b><Link to="/inventory">Mua ô tô</Link><Link to="/sell">Bán ô tô</Link><Link to="/exchange">Đổi xe</Link></div>
      <div><b>Hỗ trợ</b><Link to="/drive">Đăng ký lái thử</Link><Link to="/consult">Tư vấn chọn xe</Link><Link to="/compare">So sánh xe</Link></div>
      <div><b>Tài khoản</b><Link to="/profile">Hồ sơ</Link><Link to="/orders">Đơn đặt xe</Link><Link to="/saved">Xe đã lưu</Link></div>
    </div>
  </footer>;
}
