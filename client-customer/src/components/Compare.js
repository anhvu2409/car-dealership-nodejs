import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Results, useShowroom } from './Showroom';
import { fields, valueFor, formatSpec } from './VehicleInfo';
import { tr } from './Display';
import money from '../utils/money';
import productImage from '../utils/productImage';

export function winning(values, rule) {
  if (!rule || values.length < 2 || !values.every(Number.isFinite) || new Set(values).size < 2) return null;
  return rule === 'min' ? Math.min(...values) : Math.max(...values);
}
export default function Compare() {
  const { cars, compare: saved, toggleCompare: toggle } = useShowroom();
  const [params, setParams] = useSearchParams();
  const preview = params.has('ids');
  const compare = preview
    ? [...new Set(params.get('ids').split(','))].filter((id) => cars.some((c) => c._id === id)).slice(0, 3)
    : saved;
  function toggleCompare(id) {
    if (!preview) return toggle(id);
    const ids = compare.includes(id) ? compare.filter((key) => key !== id) : [...compare, id].slice(0, 3);
    setParams({ ids: ids.join(',') }, { replace: true });
  }
  const [diff, filter] = useState(false);
  const selected = compare.map((id) => cars.find((c) => c._id === id)).filter(Boolean);
  const rows = [
    ['price', tr('Giá niêm yết', 'List price'), 'min'],
    ...fields,
    ['equipment', tr('Tiện nghi', 'Equipment')],
    ['safety', tr('An toàn', 'Safety')],
    ['warranty', tr('Bảo hành', 'Warranty')],
  ]
    .map((field) => {
      const values = selected.map((c) => valueFor(c, field) ?? null);
      return { field, values, best: winning(values, field[2]) };
    })
    .filter(
      (r) =>
        r.values.some((v) => v != null && v !== '') &&
        (!diff || selected.length < 2 || new Set(r.values).size > 1),
    );
  return (
    <main className="tp-wrap tp-page">
      <div className="tp-heading">
        <h1>{tr('So sánh xe', 'Compare cars')}</h1>
        <Link to="/inventory">{tr('Về kho xe', 'Browse inventory')} →</Link>
      </div>
      <Results>
        {preview && (
          <p className="compare-note">
            TPV AI ·{' '}
            {tr(
              'So sánh nhanh, danh sách đã lưu vẫn được giữ nguyên.',
              'Quick comparison. Your saved selection is unchanged.',
            )}{' '}
            <Link className="text-decoration-underline" to="/compare">
              {tr('Mở danh sách của tôi', 'My comparison')}
            </Link>
          </p>
        )}
        <div className="compare-controls">
          {compare.length < 3 && (
            <label>
              {tr('Chọn tối đa 3 mẫu xe', 'Choose up to 3 vehicles')}
              <select
                className="form-select mt-2"
                value=""
                onChange={(e) => {
                  if (e.target.value) toggleCompare(e.target.value);
                }}
              >
                <option value="">{tr('Thêm xe để so sánh', 'Add a vehicle')}</option>
                {cars
                  .filter((c) => !compare.includes(c._id))
                  .map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {selected.length > 1 && (
            <label>
              <input type="checkbox" checked={diff} onChange={(e) => filter(e.target.checked)} />{' '}
              {tr('Chỉ xem khác biệt', 'Differences only')}
            </label>
          )}
        </div>
        {selected.length > 1 && (
          <p className="compare-note">
            {tr(
              'Dấu ✓ chỉ giá, mức tiêu thụ hoặc số km thấp hơn, hay thông số khác cao hơn. Chỉ so khi đủ số liệu. Dấu * là cấu hình tham khảo.',
              '✓ marks a lower price, consumption or mileage, or a higher figure for other metrics. Only complete rows are ranked. * indicates reference data.',
            )}
          </p>
        )}
        {!!selected.length && (
          <div className="table-responsive">
            <table className="tp-compare">
              <thead>
                <tr>
                  <th scope="col">{tr('Mẫu xe', 'Model')}</th>
                  {selected.map((c) => (
                    <th scope="col" key={c._id}>
                      <Link to={'/product/' + c._id}>
                        <img src={productImage(c)} alt="" />
                        {c.name}
                      </Link>
                      <button onClick={() => toggleCompare(c._id)} aria-label={tr('Bỏ ', 'Remove ') + c.name}>
                        {tr('Bỏ', 'Remove')}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ field: [key, label, rule, unit], values, best }) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    {selected.map((car, i) => {
                      const marked = best !== null && values[i] === best;
                      return (
                        <td key={car._id} className={marked ? 'metric-best' : ''}>
                          {marked && (
                            <span
                              aria-label={
                                rule === 'min' ? tr('Thấp nhất', 'Lowest') : tr('Cao nhất', 'Highest')
                              }
                            >
                              ✓{' '}
                            </span>
                          )}
                          {key === 'price' ? money(values[i]) : formatSpec(values[i], unit, key)}
                          {car.reference?.[key] && !car[key] ? ' *' : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p>{tr('Không có khác biệt.', 'No differences.')}</p>}
          </div>
        )}
      </Results>
    </main>
  );
}
