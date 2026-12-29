import {useSite} from './Portal';
import {Discovery,News} from './Discovery';
import useInventory from '../utils/useInventory';
import axios from 'axios';
import {useState, useEffect} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {Icon, Results, useShowroom} from './Showroom';
import VehicleGrid from './VehicleGrid';
import money from '../utils/money';

const defaults = [
  ['Mua xe ưng ý,','vững tay lái','Chọn xe theo hãng, giá và số chỗ ngồi.','Khám phá kho xe','/inventory'],
  ['Đến lượt bạn','cầm lái','Chọn mẫu xe và ngày bạn muốn trải nghiệm.','Đăng ký lái thử','/drive'],
  ['Đổi xe cũ,','đón xe mới','Gửi thông tin xe đang đi và chọn mẫu xe bạn muốn đổi.','Yêu cầu đổi xe','/exchange']
];
function Banner(){
  const slides=[...defaults,...useSite().content.filter(c=>c.kind==='banner').map(c=>[c.title,'',c.body,'Xem thêm',c.link||'/inventory',c.image||'/auto/drive-0.jpg'])];
  const [index,set]=useState(0);
  const [paused,pause]=useState(false);
  useEffect(()=>{
    if(paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const clock=setInterval(()=>set(i=>(i+1)%slides.length),8500);
    return ()=>clearInterval(clock);
  },[paused,slides.length]);
  const [first,second,sub,action,path]=slides[index];
  return <section className="tp-banner" aria-label="Dịch vụ TPV Auto" onMouseEnter={()=>pause(true)} onMouseLeave={()=>pause(false)} onFocus={()=>pause(true)}>
    {slides.map((s,i)=><img key={i} src={s[5]||'/auto/drive-'+i+'.jpg'} className={index===i?'visible-slide':''} alt="" fetchPriority={i===0?'high':'low'}/>)}
    <div className="tp-copy tp-wrap">
      <h1>{first}<br/><span>{second}</span></h1><p>{sub}</p>
      <Link className="tp-btn" to={path}>{action}<Icon name="arrow" size={18}/></Link>
    </div>
    <div className="slide-dots">{slides.map((s,i)=><button key={i} aria-label={s[3]} aria-pressed={index===i} onClick={()=>{set(i);pause(true);}}/>)}</div>
  </section>;
}
function Finder(){
  const logos=useSite().content.filter(c=>c.kind==='brand'&&c.image);
  const [value,change]=useState('');
  const [focused,focus]=useState(false);
  const {brands}=useShowroom();
  const navigate=useNavigate();
  const q=value.trim();
  const {products:suggestions}=useInventory('q='+encodeURIComponent(q)+'&limit=5',!!q && focused);
  return <section className="tp-finder" aria-label="Tìm kiếm xe">
    <form onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) focus(false);}} onSubmit={e=>{e.preventDefault(); navigate(q?'/inventory?q='+encodeURIComponent(q):'/inventory');}}>
      <Icon name="search"/><input aria-label="Tìm kiếm ô tô" placeholder="Tìm kiếm theo tên xe, hãng hoặc kiểu dáng" type="search" value={value} onChange={e=>{change(e.target.value);focus(true);}} onFocus={()=>focus(true)} onKeyDown={e=>{if(e.key==='Escape')focus(false);}}/>
      <button type="submit">Tìm xe <Icon name="arrow" size={17}/></button>
      {suggestions.length>0 && <div className="tp-suggestions">{suggestions.map(car=><Link key={car._id} to={'/product/'+car._id}>{car.name}<span>{money(car.price)}</span></Link>)}</div>}
    </form>
    <div className="tp-brands">
      {brands.map(brand=><Link key={brand} to={'/inventory?brand='+encodeURIComponent(brand)}>
        {logos.some(c=>c.title===brand)?<img alt="" src={logos.find(c=>c.title===brand).image}/>:['Toyota','Honda','Mazda'].includes(brand) && <img src={'/auto/'+brand.toLowerCase()+'.svg'} alt=""/>}{brand}
      </Link>)}
      <Link className="all-brands" to="/inventory">Xem tất cả <Icon name="arrow" size={17}/></Link>
    </div>
  </section>;
}
const actions=[
  ['Mua ô tô','car','Tìm xe theo ngân sách','So sánh đến 3 mẫu xe','/inventory'],
  ['Bán ô tô','check','Gửi thông tin xe đang sử dụng','Yêu cầu đại lý định giá','/sell'],
  ['Trao đổi ô tô','swap','Chọn mẫu xe muốn đổi','Trao đổi mức chênh lệch','/exchange']
];
export default function Home(){
  const {cars}=useShowroom();
  const [popular,setPopular]=useState([]);
  useEffect(()=>{
    const controller=new AbortController();
    axios.get('/api/customer/products/hot',{signal:controller.signal})
      .then(({data})=>{if(Array.isArray(data))setPopular(data);})
      .catch(()=>{ /* The main catalog remains available. */ });
    return ()=>controller.abort();
  },[]);
  return <main className="tp-home">
    <Banner/>
    <div className="tp-wrap">
      <Finder/>
      <div className="tp-services">{actions.map(([title,icon,line1,line2,path])=>
        <Link key={path} to={path}><h2>{title}<Icon name={icon} size={26}/></h2>
          <span><Icon name="check" size={16}/>{line1}</span>
          <span><Icon name="check" size={16}/>{line2}</span>
          <b>Tìm hiểu thêm <Icon name="arrow" size={16}/></b>
        </Link>)}</div>
      <section className="tp-section">
        <div className="tp-heading"><h2>Xe mới về</h2><Link to="/inventory">Xem tất cả <Icon name="arrow" size={18}/></Link></div>
        <Results>{cars.length?<VehicleGrid vehicles={cars.slice(0,8)}/>:<p>Kho xe đang được cập nhật.</p>}</Results>
      </section>
      {!!popular.length && <section className="tp-section"><h2>Xe được đặt nhiều</h2><VehicleGrid vehicles={popular}/></section>}
      <Discovery/><News/><section className="tp-faq"><h2>Câu hỏi thường gặp</h2>
        <details><summary>Làm sao để lái thử xe?</summary><p>Chọn xe trong kho, nhấn “Đăng ký lái thử” và gửi ngày mong muốn. Nhân viên sẽ liên hệ xác nhận trước khi bạn đến.</p></details>
        <details><summary>Giá hiển thị có phải giá lăn bánh?</summary><p>Giá mẫu chỉ để tham khảo. Hãy yêu cầu tư vấn để xác nhận tình trạng xe, thuế và chi phí đăng ký tại địa phương.</p></details>
        <details><summary>Tôi cần chuẩn bị gì khi đổi xe?</summary><p>Cho biết tên xe, năm sản xuất, số km đã đi và mẫu xe muốn đổi. Đại lý cần xem tình trạng thực tế trước khi báo giá.</p></details>
      </section>
    </div>
  </main>;
}
