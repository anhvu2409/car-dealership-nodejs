import {useSite} from './Portal';
import {useState, useContext, useEffect} from 'react';
import {Link, useLocation} from 'react-router-dom';
import MyContext from '../contexts/MyContext';
import {Icon,Wordmark,useShowroom} from './Showroom';

export default function Menu(){
  const { token, customer, mycart, setToken }=useContext(MyContext);
  const unread=useSite().activity?.data?.notices.filter(n=>!n.read).length;
  const { saved, compare }=useShowroom();
  const [open,setOpen]=useState(false);
  const [more,setMore]=useState(false);
  const location=useLocation();
  useEffect(()=>{ setOpen(false); setMore(false); },[location]);
  const qty=mycart.reduce((sum,x)=>sum+x.quantity,0);
  return <header className="tp-header" onKeyDown={e=>{if(e.key==='Escape'){setMore(false);setOpen(false);}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setMore(false);setOpen(false);}}}>
    <div className="tp-bar">
      <button className="tp-menu-toggle" aria-label="Danh mục" aria-expanded={open} onClick={()=>setOpen(!open)}><Icon name={open?'close':'menu'}/></button>
      <Wordmark/>
      <nav className={'tp-nav'+(open?' opened':'')} aria-label="Điều hướng">
        <Link to="/inventory">Mua xe</Link><Link to="/sell">Bán xe</Link><Link to="/exchange">Trao đổi</Link>
        <div className="tp-more">
          <button onClick={()=>setMore(!more)} aria-expanded={more}>Thêm <Icon name="down" size={15}/></button>
          {more && <div className="tp-pop">
            <Link to="/market">Chợ xe cộng đồng</Link><Link to="/chat">Chat trực tuyến</Link><Link to="/drive">Đăng ký lái thử</Link><Link to="/compare">So sánh ({compare.length})</Link><Link to="/consult">Yêu cầu tư vấn</Link>
            {token ? <><Link to="/profile">Hồ sơ · Thông báo {unread||""}</Link><Link to="/requests">Yêu cầu của tôi</Link><Link to="/orders">Đơn đặt xe</Link><Link to="/" onClick={()=>setToken('')}>Đăng xuất</Link></>
              : <><Link to="/register">Đăng ký tài khoản</Link><Link to="/activate">Kích hoạt tài khoản</Link></>}
          </div>}
        </div>
      </nav>
      <div className="tp-actions">
        <Link to="/consult" className="tp-call"><Icon name="phone" size={19}/> Tư vấn</Link>
        <Link to="/saved" aria-label={'Xe đã lưu ' + saved.length}><Icon name="heart"/>{saved.length>0 && <b>{saved.length}</b>}</Link>
        <Link to="/cart" aria-label={'Giỏ hàng ' + qty}><Icon name="cart"/>{qty>0 && <b>{qty}</b>}</Link>
        <Link className="tp-btn" to={token?'/profile':'/login'}>{token?(customer?.username||'Tài khoản'):'Đăng nhập'}</Link>
      </div>
    </div>
  </header>;
}
