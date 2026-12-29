import VehiclePrice from './VehiclePrice';
import { tr } from './Display';
import { Link } from 'react-router-dom';
import { Icon, Save, details, useShowroom } from './Showroom';

import productImage from '../utils/productImage';

export default function VehicleGrid({ vehicles }) {
  const { compare, toggleCompare } = useShowroom();
  return (
    <>
      <div className="tp-grid">
        {vehicles.map((car) => {
          const checked = compare.includes(car._id);
          return (
            <article className="tp-car" key={car._id}>
              <Save car={car} />
              <Link to={'/product/' + car._id}>
                <img src={productImage(car)} loading="lazy" alt={car.name} />
                <h3>{car.name}</h3>
                <p>{details(car)}</p>
                {(car.condition || car.managed) && (
                  <p>
                    {[
                      car.condition === 'used'
                        ? tr('Xe cũ', 'Used')
                        : car.condition === 'new'
                          ? tr('Xe mới', 'New')
                          : '',
                      car.year,
                      car.managed
                        ? car.available
                          ? tr('Còn xe', 'In stock')
                          : tr('Tạm hết xe', 'Out of stock')
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
                <VehiclePrice car={car} /> {car.sample && <small>{tr('Tham khảo', 'Estimate')}</small>}
                <span className="view-specs">
                  {tr('Xem chi tiết', 'View details')} <Icon name="arrow" size={15} />
                </span>
              </Link>
              <div>
                <label>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={compare.length >= 3 && !checked}
                    onChange={() => toggleCompare(car._id)}
                  />{' '}
                  {tr('So sánh', 'Compare')}
                </label>
                <Link to={'/buy?car=' + car._id}>{tr('Liên hệ mua', 'Contact')}</Link>
                <Link to={'/drive?car=' + car._id}>
                  {tr('Lái thử', 'Test drive')} <Icon name="arrow" size={16} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      {compare.length > 0 && (
        <Link className="tp-compare-link" to="/compare">
          {tr('So sánh xe (', 'Compare cars (')}
          {compare.length}/3) <Icon name="arrow" size={16} />
        </Link>
      )}
    </>
  );
}
