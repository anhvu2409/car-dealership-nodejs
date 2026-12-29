import { useState } from 'react';
import { tr } from './Display';
export default function PaintEditor({ car, send, busy }) {
  const [rows, set] = useState(car.paints || []);
  function update(i, change) {
    set(rows.map((row, n) => (n === i ? { ...row, ...change } : row)));
  }
  return (
    <section className="paint-editor">
      <h3>{tr('Bảng màu ngoại thất', 'Exterior colours')}</h3>
      <p>
        {tr(
          'Thêm ảnh vào album trước rồi gắn ảnh đúng màu. Khi danh sách trống, khách chỉ thấy bảng màu minh họa.',
          'Upload gallery photos first, then match them to paint colours. An empty list shows illustrative swatches only.',
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send('specs/' + car._id, { paints: rows });
        }}
      >
        {rows.map((p, i) => (
          <div className="paint-row" key={i}>
            <label>
              {tr('Tên màu', 'Colour name')}
              <input
                required
                maxLength="50"
                value={p.name}
                onChange={(e) => update(i, { name: e.target.value })}
              />
            </label>
            <label>
              {tr('Mã màu', 'Swatch')}
              <input type="color" value={p.hex} onChange={(e) => update(i, { hex: e.target.value })} />
            </label>
            <label>
              {tr('Ảnh tương ứng', 'Matching photo')}
              <select value={p.photo || ''} onChange={(e) => update(i, { photo: e.target.value })}>
                <option value="">{tr('Ảnh bìa', 'Cover photo')}</option>
                {car.gallery?.map((id, n) => (
                  <option key={id} value={id}>
                    {tr('Ảnh ', 'Photo ')}
                    {n + 1}
                  </option>
                ))}
              </select>
            </label>
            <img
              src={
                p.photo ? '/api/customer/gallery/' + p.photo : '/api/customer/products/' + car._id + '/photo'
              }
              alt={p.name}
            />
            <button type="button" onClick={() => set(rows.filter((_, n) => n !== i))}>
              {tr('Gỡ', 'Remove')}
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={rows.length >= 16}
          onClick={() => set([...rows, { name: '', hex: '#a5282d' }])}
        >
          {tr('+ Thêm màu', '+ Add colour')}
        </button>
        <button disabled={busy}>{tr('Lưu bảng màu', 'Save colours')}</button>
      </form>
    </section>
  );
}
