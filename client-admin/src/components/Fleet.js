import { tr } from './Display';
import PaintEditor from './PaintEditor';
import SpinEditor from './SpinEditor';
import { useState } from 'react';
import { Field, Rows, useOps, amount, when } from './OpsUI';

export function Fleet() {
  const cars = useOps('/api/customer/catalog'),
    stock = useOps('stock');
  const [choice, pick] = useState('');
  const car = cars.data?.find((c) => c._id === choice) || cars.data?.[0];
  if (!car)
    return (
      <>
        {cars.status}
        {tr('Hãy tạo xe tại mục Kho xe.', 'Create a car under Inventory first.')}
      </>
    );
  const units = stock.data?.filter((r) => r.product === car._id);
  return (
    <>
      <label>
        {tr('Chọn mẫu xe', 'Select model')}
        <select value={car._id} onChange={(e) => pick(e.target.value)}>
          {cars.data.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <section key={car._id}>
        <h3>
          {tr('Thông số ·', 'Specs ·')} {car.name}
        </h3>
        {cars.status}
        <form onSubmit={cars.submit('specs/' + car._id, 'patch')}>
          <Field
            name="condition"
            label={tr('Tình trạng', 'Condition')}
            optional
            options={{
              '': tr('Chưa rõ', 'Unknown'),
              new: tr('Mới', 'New'),
              used: tr('Đã qua sử dụng', 'Used'),
            }}
            value={car.condition}
          />
          {[
            ['year', tr('Năm sản xuất', 'Model year')],
            ['km', tr('Số km', 'Mileage (km)')],
            ['engine', tr('Động cơ', 'Engine')],
            ['transmission', tr('Hộp số', 'Transmission')],
            ['color', tr('Màu xe', 'Color')],
            ['drivetrain', tr('Dẫn động', 'Drivetrain')],
            ['origin', tr('Xuất xứ', 'Origin')],
            ['dimensions', tr('Kích thước D × R × C (mm)', 'Dimensions L × W × H (mm)')],
            ['power', tr('Công suất (hp)', 'Power (hp)')],
            ['torque', tr('Mô-men xoắn (Nm)', 'Torque (Nm)')],
            ['consumption', tr('Tiêu thụ (L/100 km)', 'Consumption (L/100 km)')],
            ['clearance', tr('Khoảng sáng gầm (mm)', 'Ground clearance (mm)')],
            ['trunk', tr('Dung tích cốp (L)', 'Cargo volume (L)')],
            ['description', tr('Mô tả tiếng Việt', 'Vietnamese description')],
            ['descriptionEn', tr('Mô tả tiếng Anh', 'English description')],
            ['equipment', tr('Tiện nghi', 'Features')],
            ['safety', tr('An toàn', 'Safety')],
            ['warranty', tr('Bảo hành', 'Warranty')],
            ['inspection', tr('Kết quả kiểm tra xe', 'Inspection results')],
          ].map(([key, title]) => (
            <Field
              key={key}
              name={key}
              label={title}
              value={car[key]}
              optional
              type={
                ['inspection', 'description', 'descriptionEn', 'equipment', 'safety', 'warranty'].includes(
                  key,
                )
                  ? 'textarea'
                  : ['year', 'km', 'power', 'torque', 'clearance', 'trunk', 'consumption'].includes(key)
                    ? 'number'
                    : 'text'
              }
              step={key === 'consumption' ? '0.01' : undefined}
              placeholder={car.reference?.[key] || undefined}
            />
          ))}
          <button disabled={cars.busy}>{tr('Lưu thông số', 'Save specifications')}</button>
        </form>
        <h3>{tr('Album ảnh', 'Gallery')}</h3>
        {car.gallery?.map((id) => (
          <button
            key={id}
            onClick={() =>
              window.confirm(tr('Xóa ảnh này?', 'Delete this photo?')) &&
              cars.send('gallery/' + id, null, 'delete')
            }
          >
            <img alt={tr('Góc xe', 'View')} src={'/api/customer/gallery/' + id} />{' '}
            {tr('Gỡ ảnh', 'Remove photo')}
          </button>
        ))}
        <form onSubmit={cars.submit('gallery/' + car._id)}>
          <Field
            name="image"
            label={tr('Ảnh bổ sung · tối đa 6 MB', 'Additional photo · up to 6 MB')}
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          <button disabled={cars.busy}>{tr('Thêm ảnh', 'Add photo')}</button>
        </form>
        <SpinEditor car={car} cars={cars} />
        <PaintEditor
          key={JSON.stringify([car.gallery, car.paints])}
          car={car}
          send={cars.send}
          busy={cars.busy}
        />
        <h3>{tr('Nhập và xuất kho', 'Inventory movements')}</h3>
        <p>
          {tr(
            'Từ lần nhập đầu tiên, mỗi đơn sẽ trừ đúng số xe trống theo VIN. Xe mẫu không nhận cọc.',
            'Once VINs are added, orders deduct available units by VIN. Demo cars cannot be reserved.',
          )}
        </p>
        {stock.status}
        <form onSubmit={stock.submit('stock', 'post', { product: car._id }, cars.reload)}>
          <Field
            name="vin"
            label={tr('VIN · 17 ký tự', 'VIN · 17 characters')}
            minLength="17"
            maxLength="17"
          />
          <Field name="cost" label={tr('Giá nhập (đồng)', 'Cost (VND)')} type="number" min="0" />
          <button disabled={stock.busy}>{tr('Nhập xe', 'Add unit')}</button>
        </form>
        <Rows list={units}>
          {(r) => (
            <>
              <b>{r.vin}</b> · {when(r.createdAt)} {tr('· Nhập', '· Cost')} {amount(r.cost)}
              {r.soldAt ? (
                <p>
                  {tr('Đã xuất', 'Released')} {when(r.soldAt)} · {amount(r.price)}
                </p>
              ) : r.order ? (
                tr(' · Đang đặt hàng', ' · On order')
              ) : new Date(r.until) > new Date() ? (
                tr(' · Đang giữ', ' · Reserved')
              ) : (
                <form
                  onSubmit={(e) => {
                    if (
                      !window.confirm(tr('Xác nhận bàn giao và xuất kho?', 'Confirm handover and release?'))
                    )
                      return e.preventDefault();
                    stock.submit('stock/' + r._id, 'patch')(e);
                  }}
                >
                  <Field
                    name="price"
                    type="number"
                    label={tr('Giá xuất trực tiếp', 'Direct sale price')}
                    min="1"
                    value={car.price}
                  />
                  <button>{tr('Xuất kho', 'Release')}</button>
                </form>
              )}
            </>
          )}
        </Rows>
      </section>
    </>
  );
}
export function Holds() {
  const { data, status, send, submit } = useOps('holds', 15000);
  return (
    <>
      {status}
      <Rows list={data}>
        {(r) => (
          <>
            <b>
              {r.name} · {amount(r.amount)} · {r.method}
            </b>
            <p>
              {r.customer?.name || r.customer?.username} · {r.customer?.phone} · {r.customer?.email}
            </p>
            <p>
              {tr('Mã', 'ID')} {r._id} {tr('· Hạn', '· Due')} {when(r.until)} ·{' '}
              {
                {
                  waiting: tr('Chờ cọc', 'Awaiting deposit'),
                  cancelled: tr('Hủy', 'Cancel'),
                  expired: tr('Hết hạn', 'Expired'),
                  paid: tr('Đã nhận cọc', 'Deposit received'),
                  review: tr('Thanh toán muộn, cần đối soát', 'Late payment, check required'),
                  completed: tr('Đã xuất kho', 'Released'),
                }[r.state]
              }
            </p>
            {r.state === 'waiting' && (
              <>
                {r.method === 'desk' && (
                  <button
                    onClick={() =>
                      window.confirm(
                        tr('Xác nhận đã nhận tiền tại quầy?', 'Confirm payment received at dealership?'),
                      ) && send('holds/' + r._id, { action: 'confirm' })
                    }
                  >
                    {tr('Đã nhận tiền', 'Payment received')}
                  </button>
                )}
                <button
                  onClick={() =>
                    window.confirm(tr('Hủy giữ xe?', 'Cancel reservation?')) &&
                    send('holds/' + r._id, { action: 'cancel' })
                  }
                >
                  {tr('Hủy lượt giữ', 'Cancel reservation')}
                </button>
              </>
            )}
            {r.state === 'paid' && (
              <form
                onSubmit={(e) => {
                  if (
                    !window.confirm(
                      tr('Đã bàn giao xe và thu đủ tiền?', 'Car delivered and full payment received?'),
                    )
                  )
                    return e.preventDefault();
                  submit('holds/' + r._id, 'patch', { action: 'complete' })(e);
                }}
              >
                <Field
                  name="price"
                  label={tr('Giá bán gồm tiền cọc', 'Sale price including deposit')}
                  type="number"
                  min={r.amount}
                />
                <button>{tr('Xuất kho', 'Release')}</button>
              </form>
            )}
          </>
        )}
      </Rows>
    </>
  );
}
