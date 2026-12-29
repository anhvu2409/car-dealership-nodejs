import useInventory from '../utils/useInventory';
import {Link, useParams, useSearchParams} from 'react-router-dom';
import VehicleGrid from './VehicleGrid';
import {useShowroom, Results, fuelName, bodyName, Icon} from './Showroom';

export default function Product({onlySaved=false}){
  const {cars,brands,saved,signedIn}=useShowroom();
  const {cid,keyword}=useParams();
  const [params,setParams]=useSearchParams();
  const get=k=>params.get(k)||'';
  const update=(key,value)=>{
    const next=new URLSearchParams(params);
    if(key!=='page')next.delete('page');
    if(value)next.set(key,value);else next.delete(key);
    setParams(next,{replace:key==='q'||key==='max'});
    if(key==='page')window.scrollTo(0,0);
  };
  const query = new URLSearchParams();
  for (const key of ['q','body','brand','fuel','seats','max','sort','page','condition','year','transmission']) {
    if(get(key)) query.set(key,get(key));
  }
  if (cid) query.set('cid',cid);
  if (keyword) query.set('keyword',keyword);
  if (onlySaved) query.set('ids',saved.join(','));
  const {products,total,page,pages,loading,error,retry}=useInventory(query.toString());
  const categoryName=cars.find(c=>c.category?._id===cid)?.category?.name;
  const unique=fn=>Array.from(new Set(cars.map(fn).filter(Boolean))).sort((a,b)=>String(a).localeCompare(String(b),'vi',{numeric:true}));
  const field=(key,label,options,format=v=>v)=><label>{label}<select value={get(key)} onChange={e=>update(key,e.target.value)}>
    <option value="">Tất cả</option>{options.map(o=><option key={o} value={o}>{format(o)}</option>)}
  </select></label>;
  return <main className="tp-wrap tp-page">
    <p className="tp-crumb"><Link to="/">Trang chủ</Link> / {onlySaved?'Yêu thích':'Mua xe'}</p>
    <div className="tp-heading"><h1>{onlySaved?'Xe đã lưu':cid?bodyName(categoryName)||'Kho xe':keyword?'Tìm kiếm “'+keyword+'”':'Mua ô tô'}</h1>
      <Link to="/compare"><Icon name="swap" size={17}/> So sánh xe</Link>
    </div>
    {onlySaved&&!signedIn&&<p>Đăng nhập để đồng bộ xe đã lưu trên các thiết bị.</p>}
    <div className="tp-filters">
      <label className="wide">Tìm xe<input type="search" value={get('q')} placeholder="Tên xe hoặc hãng xe" onChange={e=>update('q',e.target.value)}/></label>
      {field('brand','Hãng xe',brands)}
      {field('body','Kiểu dáng',unique(c=>c.category?.name),bodyName)}
      {field('fuel','Nhiên liệu',unique(c=>c.fuel),fuelName)}
      {field('seats','Chỗ ngồi',unique(c=>c.seats),v=>v+' chỗ')}
      {cars.some(c=>c.condition)&&field('condition','Tình trạng',['new','used'],v=>v==='used'?'Xe đã qua sử dụng':'Xe mới')}
      {cars.some(c=>c.year)&&field('year','Năm sản xuất',unique(c=>c.year))}
      {cars.some(c=>c.transmission)&&field('transmission','Hộp số',unique(c=>c.transmission))}
      <label>Giá tối đa (₫)<input type="number" placeholder="Không giới hạn" min="0" value={get('max')} onChange={e=>update('max',e.target.value)}/></label>
    </div>
    <Results>
      <div className="tp-row"><b>{loading?'Đang tìm…':total+' xe'}</b>
        <Link to={onlySaved?'/saved':'/inventory'}>Xóa bộ lọc</Link>
        <select aria-label="Sắp xếp" value={get('sort')} onChange={e=>update('sort',e.target.value)}>
          <option value="">Mới nhất</option><option value="low">Giá tăng dần</option><option value="high">Giá giảm dần</option>
        </select>
      </div>
      {error?<p role="alert">{error} <button className="btn btn-link" onClick={retry}>Thử lại</button></p> :
        loading?<p role="status">Đang tải kết quả…</p> : products.length?<VehicleGrid vehicles={products}/>:<div className="load-state">
        <p>{onlySaved&&!saved.length?'Nhấn biểu tượng trái tim trên mẫu xe bạn muốn lưu.':'Chưa có xe phù hợp. Thử bỏ bớt bộ lọc.'}</p>
        <Link className="tp-btn" to="/inventory">Xem tất cả xe</Link>
      </div>}
      {pages>1&&<nav aria-label="Trang kết quả" className="tp-pages">{Array.from({length:pages},(_,i)=><button key={i} aria-current={i+1===page?'page':undefined} onClick={()=>update('page',String(i+1))}>{i+1}</button>)}</nav>}
    </Results>
  </main>;
}
