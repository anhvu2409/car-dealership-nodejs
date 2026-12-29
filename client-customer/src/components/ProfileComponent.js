import { tr } from './Display';
import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi, useData, useSite, errorText, readFile } from './Portal';
import { useShowroom } from './Showroom';
import VehicleGrid from './VehicleGrid';
import MyContext from '../contexts/MyContext';
import money from '../utils/money';

const states = {
  waiting: tr('Chờ cọc', 'Awaiting deposit'),
  cancelled: tr('Đã hủy', 'Canceled'),
  expired: tr('Hết hạn', 'Expired'),
  paid: tr('Đã cọc', 'Deposit paid'),
  review: tr('Chờ đối soát', 'Pending reconciliation'),
  completed: tr('Đã bàn giao', 'Delivered'),
};
export default function Profile() {
  const { setCustomer, setToken } = useContext(MyContext);
  const navigate = useNavigate();
  function signOut(){
    setToken('');
    navigate('/home', {replace:true});
  }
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
      say(tr('Đã cập nhật hồ sơ.', 'Profile updated.'));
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
  const heading=<div className="profile-heading">
    <h1>{user?<>{tr('Xin chào,','Welcome,')} {user.name||user.username}</>:tr('Tài khoản của tôi','My account')}</h1>
    <button className="profile-signout" type="button" onClick={signOut}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"/></svg>
      {tr('Đăng xuất','Sign out')}
    </button>
  </div>;
  if(!user)return <main className="hub">{heading}<p role="status">{error||tr('Đang tải hồ sơ…','Loading profile…')}</p>{error&&<button onClick={reload}>{tr('Thử lại','Retry')}</button>}</main>;
  return (
    <main className="hub">
      {heading}
      <nav className="chips">
        <Link to="/orders">{tr('Đơn hàng', 'Orders')}</Link>
        <Link to="/requests">{tr('Lịch hẹn và yêu cầu', 'Appointments and requests')}</Link>
        <Link to="/market?mine=1">{tr('Tin của tôi', 'My posts')}</Link>
        <Link to="?chat=staff">{tr('Tin nhắn', 'Message')}</Link>
      </nav>
      <p role="status">{message || holds.error || activity.error}</p>
      <div className="hub-columns">
        <section>
          <h2>{tr('Thông tin cá nhân', 'Personal details')}</h2>
          {user.avatar && (
            <img className="avatar" src={user.avatar} alt={tr('Ảnh đại diện', 'Profile photo')} />
          )}
          <p>{user.email}</p>
          <form onSubmit={save}>
            <label>
              {tr('Họ và tên', 'Full name')}
              <input name="name" maxLength="100" defaultValue={user.name} required />
            </label>
            <label>
              {tr('Số điện thoại', 'Phone number')}
              <input type="tel" name="phone" defaultValue={user.phone} />
            </label>
            <label>
              {tr('Địa chỉ', 'Address')}
              <input name="address" maxLength="250" defaultValue={user.address} />
            </label>
            <label>
              {tr('Ảnh đại diện · tối đa 500 KB', 'Profile photo · up to 500 KB')}
              <input name="avatar" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            <button className="tp-btn">{tr('Lưu thay đổi', 'Save changes')}</button>
          </form>
        </section>
        <section>
          <h2>{tr('Thông báo', 'Notifications')}</h2>
          {activity.data?.notices.some((n) => !n.read) && (
            <button onClick={() => update('read')}>{tr('Đánh dấu đã đọc', 'Mark as read')}</button>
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
          {!activity.data?.notices.length && <p>{tr('Chưa có thông báo.', 'No notifications.')}</p>}
          <h2>{tr('Giữ xe', 'Reservations')}</h2>
          {!holds.data?.length && <p>{tr('Chưa có lượt giữ xe.', 'No reservations yet.')}</p>}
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
                    {h.method === 'desk'
                      ? tr('Đặt cọc tại quầy', 'Pay deposit at dealership')
                      : tr('Thanh toán thử nghiệm', 'Test payment')}{' '}
                    {tr('trước', 'before')} {new Date(h.until).toLocaleString('vi-VN')}
                  </p>
                  <button onClick={() => update(null, h._id)}>
                    {tr('Hủy giữ xe', 'Cancel reservation')}
                  </button>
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
            <h2>
              {key === 'watch' ? tr('Đang theo dõi giá', 'Price alerts') : tr('Xe đã xem', 'Recently viewed')}
            </h2>
            {key === 'recent' && (
              <button onClick={() => update('clear')}>{tr('Xóa lịch sử', 'Clear history')}</button>
            )}
            <VehicleGrid vehicles={vehicles} />
          </section>
        ) : null;
      })}
    </main>
  );
}
