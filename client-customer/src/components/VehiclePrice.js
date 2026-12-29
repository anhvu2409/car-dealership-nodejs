import money from '../utils/money';
import { tr } from './Display';
export default function VehiclePrice({ car }) {
  return (
    <div className="vehicle-price">
      {car.discountPercent > 0 && car.listPrice > car.price && (
        <div>
          <del>{money(car.listPrice)}</del>{' '}
          <span>
            {tr('Giảm', 'Save')} {car.discountPercent}%
          </span>
        </div>
      )}
      <strong>{money(car.price)}</strong>
    </div>
  );
}
