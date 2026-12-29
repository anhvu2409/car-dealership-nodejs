import {Link} from 'react-router-dom';
import {Results,useShowroom,bodyName,fuelName} from './Showroom';
import money from '../utils/money';
import productImage from '../utils/productImage';
export default function Compare(){
  const {cars,compare,toggleCompare}=useShowroom();
  const selected=compare.map(id=>cars.find(c=>c._id===id)).filter(Boolean);
  const fields=[['Giá tham khảo',c=>money(c.price)],['Hãng',c=>c.brand],['Kiểu dáng',c=>bodyName(c.category?.name)],['Nhiên liệu',c=>fuelName(c.fuel)],['Số chỗ',c=>c.seats],
    ['Đời xe',c=>c.year],['Động cơ',c=>c.engine],['Hộp số',c=>c.transmission],['Dẫn động',c=>c.drivetrain],
    ['Số km',c=>c.km?.toLocaleString('vi-VN')],['Màu',c=>c.color]].filter(([,value])=>selected.some(c=>value(c)));
  return <main className="tp-wrap tp-page">
    <div className="tp-heading"><h1>So sánh xe</h1><Link to="/inventory">Về kho xe</Link></div>
    <Results>
      {compare.length<3&&<label>Chọn tối đa 3 mẫu xe
        <select className="form-select mt-2" value="" onChange={e=>{if(e.target.value)toggleCompare(e.target.value);}}>
          <option value="">Thêm xe để so sánh</option>
          {cars.filter(c=>!compare.includes(c._id)).map(c=><option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </label>}
      {!!selected.length && <div className="table-responsive"><table className="tp-compare"><thead>
        <tr><th>Mẫu xe</th>{selected.map(c=><th key={c._id}>
          <Link to={'/product/'+c._id}><img src={productImage(c)} alt=""/>{c.name}</Link>
          <button onClick={()=>toggleCompare(c._id)} aria-label={'Bỏ '+c.name}>Bỏ</button></th>)}</tr>
      </thead><tbody>{fields.map(([label,fn])=><tr key={label}><th>{label}</th>{selected.map(c=><td key={c._id}>{fn(c)||'—'}</td>)}</tr>)}</tbody></table></div>}
    </Results>
  </main>;
}
