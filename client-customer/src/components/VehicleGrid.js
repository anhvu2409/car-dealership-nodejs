import { Link } from 'react-router-dom';
import { Icon, Save, details, useShowroom } from './Showroom';
import money from '../utils/money';
import productImage from '../utils/productImage';

export default function VehicleGrid({vehicles}){
  const {compare,toggleCompare}=useShowroom();
  return <>
    <div className="tp-grid">{vehicles.map(car=>{
      const checked=compare.includes(car._id);
      return <article className="tp-car" key={car._id}>
        <Save car={car}/>
        <Link to={'/product/'+car._id}>
          <img src={productImage(car)} loading="lazy" alt={car.name}/>
          <h3>{car.name}</h3>
          <p>{details(car)}</p>
          {(car.condition||car.managed)&&<p>{[car.condition==='used'?'Xe cũ':car.condition==='new'?'Xe mới':'',car.year,car.managed?(car.available?'Còn xe':'Tạm hết xe'):''].filter(Boolean).join(' · ')}</p>}
          <strong>{money(car.price)}</strong> {car.sample&&<small>Tham khảo</small>}
        </Link>
        <div><label><input type="checkbox" checked={checked} disabled={compare.length>=3&&!checked} onChange={()=>toggleCompare(car._id)}/> So sánh</label>
          <Link to={'/drive?car='+car._id}>Lái thử <Icon name="arrow" size={16}/></Link></div>
      </article>;
    })}</div>
    {compare.length>0 && <Link className="tp-compare-link" to="/compare">So sánh xe ({compare.length}/3) <Icon name="arrow" size={16}/></Link>}
  </>;
}
