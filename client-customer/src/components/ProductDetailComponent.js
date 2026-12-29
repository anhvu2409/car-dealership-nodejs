import {Gallery,Availability,Fees} from './VehicleExtras';
import {Posts} from './Market';
import axios from 'axios';
import { useContext, useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import MyContext from '../contexts/MyContext';
import { Results, useShowroom, bodyName, fuelName, Icon } from './Showroom';
import VehicleGrid from './VehicleGrid';
import money from '../utils/money';

import estimate from '../utils/estimate';

function Estimator({price,id}){
  const [percent,setPercent]=useState('30');
  const [months,setMonths]=useState('60');
  const [rate,setRate]=useState('8');
  const [quote,setQuote]=useState(null);
  const signature=JSON.stringify([id,price,percent,rate,months]);
  const preview=estimate(price,percent,rate,months);
  const valid=!!preview;
  useEffect(()=>{
    if(!valid) return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try {
        const {data}=await axios.post('/api/customer/products/'+id+'/estimate',
          {percent:Number(percent),rate:Number(rate),months:Number(months)}, {signal:controller.signal});
        if(!controller.signal.aborted)setQuote({signature,data});
      } catch {
        if(!controller.signal.aborted)setQuote({signature,error:true});
      }
    },240);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[signature,valid,id,percent,rate,months]);
  const current=quote?.signature===signature?quote:null;
  const values=current?.data || preview;
  return <section className="tp-finance">
    <h2>Ước tính trả góp</h2>
    <div className="tp-filters">
      <label>Trả trước (%)<input type="number" min="0" max="100" value={percent} onChange={e=>setPercent(e.target.value)}/></label>
      <label>Thời hạn vay<select value={months} onChange={e=>setMonths(e.target.value)}>{[12,24,36,48,60,72,84,96].map(m=><option key={m} value={m}>{m} tháng</option>)}</select></label>
      <label>Lãi suất (%/năm)<input type="number" min="0" max="100" step="0.1" value={rate} onChange={e=>setRate(e.target.value)}/></label>
    </div>
    {values?<div className="tp-breakdown" aria-live="polite">
      <span>Trả trước <b>{money(values.upfront)}</b></span><span>Khoản vay <b>{money(values.principal)}</b></span>
      <span>Tổng tiền lãi <b>{money(values.interest)}</b></span><span>Mỗi tháng <b>{money(values.monthly)}</b></span>
    </div>:<p role="alert">Nhập tỷ lệ từ 0 đến 100%.</p>}
    {current?.error && <p role="status">Đang dùng giá trên thiết bị. Chưa xác nhận được giá từ kho xe.</p>}
    {current?.data && current.data.price!==price && <p role="status">Giá xe mới trong kho là {money(current.data.price)}. Hãy tải lại trang trước khi đặt.</p>}
    <small>Minh họa với lãi suất cố định và số tiền trả đều hằng tháng, chưa gồm phí và bảo hiểm. Điều kiện thực tế do bên cho vay xác nhận.</small>
  </section>;
}

function Vehicle({car}){
  const {addToCart,cartBusy}=useContext(MyContext);
  const {cars,compare,toggleCompare}=useShowroom();
  const [added,setAdded]=useState(false);
  const related=cars.filter(c=>c._id!==car._id && (c.category?._id===car.category?._id || c.brand===car.brand)).slice(0,4);
  const checked=compare.includes(car._id);
  return <>
    <p className="tp-crumb"><Link to="/">Trang chủ</Link> / <Link to="/inventory">Mua xe</Link> / {car.name}</p>
    <article className="tp-detail">
      <Gallery car={car}/>
      <div>
        <Link to={'/inventory?brand='+encodeURIComponent(car.brand||'')}>{car.brand}</Link>
        <h1>{car.name}</h1><strong>{money(car.price)}</strong>
        {car.sample && <p>Giá mẫu tham khảo. Liên hệ đại lý để xác nhận giá và tình trạng xe.</p>}
        <dl>{[['Kiểu dáng',bodyName(car.category?.name)],['Nhiên liệu',fuelName(car.fuel)],['Số chỗ',car.seats],
          ['Năm',car.year],['Động cơ',car.engine],['Hộp số',car.transmission],['Dẫn động',car.drivetrain],
          ['Màu',car.color],['Tình trạng',car.condition?(car.condition==='used'?'Đã qua sử dụng':'Xe mới'):null],
          ['Quãng đường',car.km!=null?car.km.toLocaleString('vi-VN')+' km':null]].filter(([,v])=>v).map(([key,v])=><div key={key}><dt>{key}</dt><dd>{v||'—'}</dd></div>)}</dl>
        <Availability car={car}/><div className="tp-detail-buttons">
          <Link className="tp-btn" to={'/drive?car='+car._id}>Đăng ký lái thử</Link>
          <button className="tp-btn secondary" disabled={cartBusy} onClick={()=>{addToCart(car,1);setAdded(true);}}><Icon name="cart" size={18}/> Thêm vào giỏ</button>
        </div>
        {added && <p role="status">Đã thêm xe. <Link to="/cart">Xem giỏ hàng →</Link></p>}
        <div className="tp-row">
          {checked||compare.length<3?<button onClick={()=>toggleCompare(car._id)}>{checked?'Bỏ so sánh':'+ So sánh'}</button>:null}
          {compare.length>0&&<Link to="/compare">So sánh ({compare.length})</Link>}
          <Link to={'/exchange?car='+car._id}>Đổi xe</Link><Link to={'/consult?car='+car._id}>Tư vấn</Link>
        </div>
      </div>
    </article>
    <Fees price={car.price}/>
    <Estimator price={car.price} id={car._id}/>
    <Posts product={car._id}/>
    {!!related.length && <section className="tp-section"><h2>Xe tương tự</h2><VehicleGrid vehicles={related}/></section>}
  </>;
}
export default function ProductDetail(){
  const {id}=useParams();
  const {cars}=useShowroom();
  const car=cars.find(c=>c._id===id);
  return <main className="tp-wrap tp-page"><Results>
    {car?<Vehicle key={id} car={car}/>:<p>Xe đã ngừng hiển thị. <Link to="/inventory">Quay lại kho xe</Link></p>}
  </Results></main>;
}
