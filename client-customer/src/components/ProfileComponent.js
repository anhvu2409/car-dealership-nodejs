import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi, useData, useSite, errorText, readFile } from './Portal';
import { useShowroom } from './Showroom';
import VehicleGrid from './VehicleGrid';
import MyContext from '../contexts/MyContext';
import money from '../utils/money';

const states = {
  waiting: 'Chờ cọc',
  cancelled: 'Đã hủy',
  expired: 'Hết hạn',
  paid: 'Đã cọc',
  review: 'Chờ đối soát',
  completed: 'Đã bàn giao',
};
export default function Profile() {
  const { setCustomer } = useContext(MyContext);
  const { data: user, error, reload } = useData('profile');
  const { activity } = useSite(),
    { cars } = useShowroom();
  const holds = useData('holds', 15000);
  const api = useApi(),
    [message, say] = useState('');
  async function save(e) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      const data = Object.fromEntries(new FormData(form));
      data.avatar = await readFile(data.avatar);
      const { avatar, ...customer } = await api('profile', 'patch', data);
      setCustomer(customer);
      reload();
      say('Đã cập nhật hồ sơ.');
    } catch (e) {
      say(errorText(e));
    }
  }
  async function update(action, id) {
    try {
      if (id) {
        await api('holds/' + id, 'delete');
        holds.reload();
      } else await api('activity', 'patch', { action });
      activity.reload();
      say('');
    } catch (e) {
      say(errorText(e));
    }
  }
  if (!user) return <main className="hub">{error || 'Đang tải hồ sơ…'}</main>;
  return (
    <main className="hub">
      <h1>Xin chào, {user.name || user.username}</h1>
      <nav className="chips">
        <Link to="/orders">Đơn hàng</Link>
        <Link to="/requests">Lịch hẹn và yêu cầu</Link>
        <Link to="/market">Tin của tôi</Link>
        <Link to="/chat">Tin nhắn</Link>
      </nav>
      <p role="status">{message || holds.error || activity.error}</p>
      <div className="hub-columns">
        <section>
          <h2>Thông tin cá nhân</h2>
          {user.avatar && <img className="avatar" src={user.avatar} alt="Ảnh đại diện" />}
          <p>{user.email}</p>
          <form onSubmit={save}>
            <label>
              Họ và tên
              <input name="name" maxLength="100" defaultValue={user.name} required />
            </label>
            <label>
              Số điện thoại
              <input type="tel" name="phone" defaultValue={user.phone} />
            </label>
            <label>
              Địa chỉ
              <input name="address" maxLength="250" defaultValue={user.address} />
            </label>
            <label>
              Ảnh đại diện · tối đa 500 KB
              <input name="avatar" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            <button className="tp-btn">Lưu thay đổi</button>
          </form>
        </section>
        <section>
          <h2>Thông báo</h2>
          {activity.data?.notices.some((n) => !n.read) && (
            <button onClick={() => update('read')}>Đánh dấu đã đọc</button>
          )}
          {activity.data?.notices.map((n) => (
            <p className="notice" key={n._id}>
              <Link to={n.link}>
                {!n.read && '● '}
                {n.text}
              </Link>
              <br />
              <small>{new Date(n.createdAt).toLocaleString('vi-VN')}</small>
            </p>
          ))}
          {!activity.data?.notices.length && <p>Chưa có thông báo.</p>}
          <h2>Giữ xe</h2>
          {!holds.data?.length && <p>Chưa có lượt giữ xe.</p>}
          {holds.data?.map((h) => (
            <div className="notice" key={h._id}>
              <b>
                {h.name} · {states[h.state]}
              </b>
              <p>
                {money(h.amount)} · {h._id}
              </p>
              {h.state === 'waiting' && (
                <>
                  <p>
                    {h.method === 'desk' ? 'Đặt cọc tại quầy' : 'Thanh toán thử nghiệm'} trước{' '}
                    {new Date(h.until).toLocaleString('vi-VN')}
                  </p>
                  <button onClick={() => update(null, h._id)}>Hủy giữ xe</button>
                </>
              )}
            </div>
          ))}
        </section>
      </div>
      {['watch', 'recent'].map((key) => {
        const vehicles =
          activity.data?.[key].map((id) => cars.find((c) => c._id === id)).filter(Boolean) || [];
        return vehicles.length ? (
          <section key={key} className="tp-section">
            <h2>{key === 'watch' ? 'Đang theo dõi giá' : 'Xe đã xem'}</h2>
            {key === 'recent' && <button onClick={() => update('clear')}>Xóa lịch sử</button>}
            <VehicleGrid vehicles={vehicles} />
          </section>
        ) : null;
      })}
    </main>
  );
}
