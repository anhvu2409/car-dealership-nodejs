import { useState } from 'react';
import { Field, Rows, useOps, amount, when } from './OpsUI';

export function Fleet() {
  const cars = useOps('/api/customer/catalog'),
    stock = useOps('stock');
  const [choice, pick] = useState('');
  const car = cars.data?.find((c) => c._id === choice) || cars.data?.[0];
  if (!car) return <>{cars.status}Hãy tạo xe tại mục Kho xe.</>;
  const units = stock.data?.filter((r) => r.product === car._id);
  return (
    <>
      <label>
        Chọn mẫu xe
        <select value={car._id} onChange={(e) => pick(e.target.value)}>
          {cars.data.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <section key={car._id}>
        <h3>Thông số · {car.name}</h3>
        {cars.status}
        <form onSubmit={cars.submit('specs/' + car._id, 'patch')}>
          <Field
            name="condition"
            label="Tình trạng"
            optional
            options={{ '': 'Chưa rõ', new: 'Mới', used: 'Đã qua sử dụng' }}
            value={car.condition}
          />
          {[
            ['year', 'Năm sản xuất'],
            ['km', 'Số km'],
            ['engine', 'Động cơ'],
            ['transmission', 'Hộp số'],
            ['color', 'Màu xe'],
            ['drivetrain', 'Dẫn động'],
            ['inspection', 'Kết quả kiểm tra xe'],
          ].map(([key, title]) => (
            <Field
              key={key}
              name={key}
              label={title}
              value={car[key]}
              optional
              type={key === 'inspection' ? 'textarea' : ['year', 'km'].includes(key) ? 'number' : 'text'}
            />
          ))}
          <button disabled={cars.busy}>Lưu thông số</button>
        </form>
        <h3>Album ảnh</h3>
        {car.gallery?.map((id) => (
          <button
            key={id}
            onClick={() => window.confirm('Xóa ảnh này?') && cars.send('gallery/' + id, null, 'delete')}
          >
            <img alt="Góc xe" src={'/api/customer/gallery/' + id} /> Gỡ ảnh
          </button>
        ))}
        <form onSubmit={cars.submit('gallery/' + car._id)}>
          <Field
            name="image"
            label="Ảnh bổ sung · tối đa 6 MB"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          <button disabled={cars.busy}>Thêm ảnh</button>
        </form>
        <h3>Nhập và xuất kho</h3>
        <p>Từ lần nhập đầu tiên, mỗi đơn sẽ trừ đúng số xe trống theo VIN. Xe mẫu không nhận cọc.</p>
        {stock.status}
        <form onSubmit={stock.submit('stock', 'post', { product: car._id }, cars.reload)}>
          <Field name="vin" label="VIN · 17 ký tự" minLength="17" maxLength="17" />
          <Field name="cost" label="Giá nhập (đồng)" type="number" min="0" />
          <button disabled={stock.busy}>Nhập xe</button>
        </form>
        <Rows list={units}>
          {(r) => (
            <>
              <b>{r.vin}</b> · {when(r.createdAt)} · Nhập {amount(r.cost)}
              {r.soldAt ? (
                <p>
                  Đã xuất {when(r.soldAt)} · {amount(r.price)}
                </p>
              ) : r.order ? (
                ' · Đang đặt hàng'
              ) : new Date(r.until) > new Date() ? (
                ' · Đang giữ'
              ) : (
                <form
                  onSubmit={(e) => {
                    if (!window.confirm('Xác nhận bàn giao và xuất kho?')) return e.preventDefault();
                    stock.submit('stock/' + r._id, 'patch')(e);
                  }}
                >
                  <Field name="price" type="number" label="Giá xuất trực tiếp" min="1" value={car.price} />
                  <button>Xuất kho</button>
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
              Mã {r._id} · Hạn {when(r.until)} ·{' '}
              {
                {
                  waiting: 'Chờ cọc',
                  cancelled: 'Hủy',
                  expired: 'Hết hạn',
                  paid: 'Đã nhận cọc',
                  review: 'Thanh toán muộn, cần đối soát',
                  completed: 'Đã xuất kho',
                }[r.state]
              }
            </p>
            {r.state === 'waiting' && (
              <>
                {r.method === 'desk' && (
                  <button
                    onClick={() =>
                      window.confirm('Xác nhận đã nhận tiền tại quầy?') &&
                      send('holds/' + r._id, { action: 'confirm' })
                    }
                  >
                    Đã nhận tiền
                  </button>
                )}
                <button
                  onClick={() =>
                    window.confirm('Hủy giữ xe?') && send('holds/' + r._id, { action: 'cancel' })
                  }
                >
                  Hủy lượt giữ
                </button>
              </>
            )}
            {r.state === 'paid' && (
              <form
                onSubmit={(e) => {
                  if (!window.confirm('Đã bàn giao xe và thu đủ tiền?')) return e.preventDefault();
                  submit('holds/' + r._id, 'patch', { action: 'complete' })(e);
                }}
              >
                <Field name="price" label="Giá bán gồm tiền cọc" type="number" min={r.amount} />
                <button>Xuất kho</button>
              </form>
            )}
          </>
        )}
      </Rows>
    </>
  );
}
