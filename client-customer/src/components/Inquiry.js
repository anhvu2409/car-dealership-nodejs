import {Slots,Valuation} from './VehicleExtras';
import {useContext, useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import {useShowroom,Results,Icon} from './Showroom';
import productImage from '../utils/productImage';

const types={
  sell:['Bán ô tô','Cho chúng tôi biết về chiếc xe của bạn. Đại lý sẽ liên hệ để trao đổi về tình trạng xe và giá đề xuất.','Gửi yêu cầu định giá'],
  exchange:['Đổi ô tô','Chọn xe muốn đổi và cung cấp thông tin xe hiện tại để đại lý tư vấn mức chênh lệch.','Gửi yêu cầu đổi xe'],
  drive:['Đăng ký lái thử','Chọn xe và ngày thuận tiện. Lịch hẹn có hiệu lực sau khi nhân viên xác nhận với bạn.','Gửi đăng ký lái thử'],
  consult:['Tư vấn chọn xe','Chia sẻ nhu cầu hoặc ngân sách của bạn để nhận tư vấn từ TPV Auto.','Yêu cầu gọi lại']
};

export default function Inquiry({type}){
  const {customer,token}=useContext(MyContext);
  const {cars}=useShowroom();
  const [params]=useSearchParams();
  const [targetId,select]=useState(params.get('car')||'');
  const car=cars.find(c=>c._id===targetId);
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState('');
  const [reference,done]=useState('');
  const [title,description,button]=types[type];
  const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    fail('');
    const values=Object.fromEntries(new FormData(e.currentTarget));
    if(values.year){values.year=Number(values.year);values.km=Number(values.km);}
    setBusy(true);
    try{
      const config=token?{headers:{Authorization:'Bearer '+token}}:{};
      const {data}=await axios.post('/api/customer/inquiries',{...values,type,note:values.note.trim()},config);
      done(data.reference.slice(0,8).toUpperCase());window.scrollTo(0,0);
    }catch(err){fail(err.response?.data?.message||'Không gửi được yêu cầu. Vui lòng thử lại.');}
    finally{setBusy(false);}
  }
  if(reference)return <main className="tp-wrap tp-page load-state" role="status"><h1>Đã nhận yêu cầu</h1><p>Mã yêu cầu <b>{reference}</b>. Vui lòng chờ đại lý liên hệ để xác nhận.</p>{token&&<p><Link className="text-primary" to="/requests">Theo dõi yêu cầu</Link></p>}<Link className="tp-btn" to="/inventory">Khám phá kho xe</Link></main>;
  return <main className="tp-wrap tp-page tp-inquiry">
    <div><Link to="/">← Trang chủ</Link><h1>{title}</h1><p>{description}</p>
      <img alt={car?.name||''} src={car?productImage(car):'/auto/drive-2.jpg'}/>
    </div>
    <form className="tp-form" onSubmit={submit}>
      {type!=='sell'&&<Results><label className="wide">Xe quan tâm {type==='consult'?'(không bắt buộc)':'*'}
        <select name="targetId" required={type!=='consult'} value={car?targetId:''} onChange={e=>select(e.target.value)}>
          <option value="">Chọn mẫu xe</option>
          {cars.map(c=><option value={c._id} key={c._id}>{c.name}</option>)}
        </select>
      </label></Results>}
      {(type==='sell'||type==='exchange')&&<>
        <label className="wide">Xe hiện tại *<input name="vehicle" maxLength={120} placeholder="Ví dụ Toyota Vios 1.5G" required/></label>
        <label>Năm sản xuất *<input name="year" type="number" min={1950} max={Number(today.slice(0,4))+1} placeholder="2021" required/></label>
        <label>Số km đã đi *<input name="km" type="number" min="0" max="5000000" placeholder="30000" required/></label>
      </>}
      {type==='drive'&&<Slots today={today}/>}{(type==='sell'||type==='exchange')&&<Valuation/>}
      <label>Họ và tên *<input name="name" autoComplete="name" maxLength={80} defaultValue={customer?.name} required/></label>
      <label>Số điện thoại *<input name="phone" type="tel" autoComplete="tel" placeholder="09xx xxx xxx" maxLength={24} defaultValue={customer?.phone} required/></label>
      <label className="wide">Ghi chú<textarea name="note" rows={3} maxLength={500} placeholder="Khu vực, giờ tiện liên hệ hoặc nhu cầu khác"/></label>
      <small className="wide">Thông tin này được gửi cho TPV Auto để liên hệ về yêu cầu của bạn.</small>
      {error&&<p role="alert" className="wide text-danger">{error}</p>}
      <button className="tp-btn wide" disabled={busy||((type==='drive'||type==='exchange')&&!car)}>{busy?'Đang gửi…':button}<Icon name="arrow" size={18}/></button>
    </form>
  </main>;
}
