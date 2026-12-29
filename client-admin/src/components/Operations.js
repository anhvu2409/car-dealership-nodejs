import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Field, Rows, useOps, when, amount } from './OpsUI';
import { Fleet, Holds } from './Fleet';

const roles = { sales: 'Tư vấn viên', manager: 'Quản lý' };
function Staff() {
  const { data, status, send, submit } = useOps('staff');
  return (
    <>
      {status}
      <form onSubmit={submit('staff')}>
        <Field name="username" label="Tên đăng nhập" minLength="3" />
        <Field
          type="password"
          autoComplete="new-password"
          name="password"
          label="Mật khẩu · tối thiểu 10 ký tự"
          minLength="10"
        />
        <Field name="role" label="Quyền" options={roles} />
        <button>Tạo nhân viên</button>
      </form>
      <Rows list={data}>
        {(u) => (
          <>
            <b>{u.username}</b> · {roles[u.role] || 'Quản trị viên'}
            {roles[u.role] && (
              <>
                <button onClick={() => send('staff/' + u._id, { role: u.role, disabled: !u.disabled })}>
                  {u.disabled ? 'Mở khóa' : 'Khóa'}
                </button>
                <button
                  onClick={() =>
                    window.confirm('Đổi quyền nhân viên?') &&
                    send('staff/' + u._id, {
                      role: u.role === 'sales' ? 'manager' : 'sales',
                      disabled: !!u.disabled,
                    })
                  }
                >
                  Chuyển sang {u.role === 'sales' ? 'quản lý' : 'tư vấn'}
                </button>
              </>
            )}
          </>
        )}
      </Rows>
    </>
  );
}
function Audit() {
  const { data, status } = useOps('audit');
  return (
    <>
      {status}
      <Rows list={data}>
        {(r) => (
          <>
            {when(r.createdAt)} · <b>{r.actor}</b> · {r.method} {r.path} · HTTP {r.status}
          </>
        )}
      </Rows>
    </>
  );
}
function Calendar() {
  const [month, set] = useState(new Date(Date.now() + 25200000).toISOString().slice(0, 7));
  const { data, status } = useOps(month ? 'appointments?month=' + month : null);
  return (
    <>
      <label>
        Tháng
        <input type="month" value={month} onChange={(e) => set(e.target.value)} />
      </label>
      <Link to="/admin/inquiries">Cập nhật lịch trong Yêu cầu →</Link>
      {status}
      <Rows list={data}>
        {(r) => (
          <>
            <b>
              {r.preferredDate} · {r.slot || 'Chưa chọn giờ'} · {r.branch}
            </b>
            <p>
              {r.target?.name} · {r.name} · {r.phone} ·{' '}
              {{ new: 'Mới', contacted: 'Đã liên hệ', scheduled: 'Đã hẹn', closed: 'Đã đóng' }[r.status]}
            </p>
          </>
        )}
      </Rows>
    </>
  );
}
function CRM() {
  const customers = useOps('customers'),
    [id, set] = useState('');
  const { data, status, send, submit } = useOps('notes' + (id ? '?customer=' + id : ''));
  return (
    <>
      {customers.status}
      <label>
        Khách hàng
        <select value={id} onChange={(e) => set(e.target.value)}>
          <option value="">Tất cả khách</option>
          {customers.data?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name || c.username} · {c.email}
            </option>
          ))}
        </select>
      </label>
      {id && (
        <form key={id} onSubmit={submit('notes', 'post', { customer: id })}>
          <Field name="text" type="textarea" label="Ghi chú nội bộ" maxLength="1000" />
          <Field name="due" type="date" label="Ngày cần liên hệ" optional />
          <button>Lưu ghi chú</button>
        </form>
      )}
      {status}
      <Rows list={data}>
        {(r) => (
          <>
            <b>{customers.data?.find((c) => c._id === r.customer)?.username}</b> · {r.actor} ·{' '}
            {when(r.createdAt)}
            <p>{r.text}</p>
            {r.due && (
              <>
                Hẹn {r.due}{' '}
                <button onClick={() => send('notes/' + r._id, { done: !r.done })}>
                  {r.done ? 'Đã xong · Mở lại' : 'Đánh dấu xong'}
                </button>
              </>
            )}
          </>
        )}
      </Rows>
    </>
  );
}
function Chat() {
  const threads = useOps('threads', 7000),
    [id, set] = useState('');
  const { data, status, submit } = useOps(id ? 'chat/' + id : null, 5000);
  return (
    <>
      {threads.status}
      <label>
        Hội thoại
        <select value={id} onChange={(e) => set(e.target.value)}>
          <option value="">Chọn khách hàng</option>
          {threads.data?.map((t) => (
            <option key={t._id} value={t._id}>
              {t.last.name} · {t.last.text.slice(0, 60)}
            </option>
          ))}
        </select>
      </label>
      {status}
      {id && (
        <>
          <div className="thread">
            <Rows list={data?.slice().reverse()}>
              {(m) => (
                <>
                  <b>{m.staff || m.name}</b> · {when(m.createdAt)}
                  <p>{m.text}</p>
                </>
              )}
            </Rows>
          </div>
          <form key={id} onSubmit={submit('chat/' + id)}>
            <Field name="text" type="textarea" label="Trả lời" maxLength="1000" />
            <button>Gửi</button>
          </form>
        </>
      )}
    </>
  );
}
function Posts() {
  const [approved, set] = useState(false);
  const { data, status, send } = useOps('posts' + (approved ? '?status=approved' : ''));
  const cars = useOps('/api/customer/catalog');
  return (
    <>
      <button onClick={() => set(!approved)}>{approved ? 'Xem hàng chờ duyệt' : 'Xem bài đã đăng'}</button>
      {status}
      <Rows list={data}>
        {(p) => (
          <>
            <b>
              {p.author} · {p.title || cars.data?.find((c) => c._id === p.product)?.name} ·{' '}
              {p.rating ? p.rating + ' sao' : amount(p.price)}
            </b>
            {p.photo && <img src={p.photo} alt="Đính kèm" />}
            <p>
              {p.body} {p.phone}
            </p>
            {!approved && (
              <button onClick={() => send('posts/' + p._id, { status: 'approved' })}>Duyệt đăng</button>
            )}
            <button onClick={() => send('posts/' + p._id, { status: 'rejected' })}>
              {approved ? 'Ẩn bài' : 'Từ chối'}
            </button>
          </>
        )}
      </Rows>
    </>
  );
}
function Vouchers() {
  const { data, status, send, submit } = useOps('vouchers');
  return (
    <>
      {status}
      <form onSubmit={submit('vouchers')}>
        <Field name="code" label="Mã giảm giá" />
        <Field name="discount" label="Giảm (đồng)" min="1" type="number" />
        <Field name="expires" type="date" label="Ngày cuối áp dụng" />
        <button>Tạo mã</button>
      </form>
      <Rows list={data}>
        {(r) => (
          <>
            <b>{r.code}</b> · {amount(r.discount)} · {when(r.expires)}{' '}
            <button onClick={() => send('vouchers/' + r._id, { active: !r.active })}>
              {r.active ? 'Tắt' : 'Bật'}
            </button>
          </>
        )}
      </Rows>
    </>
  );
}
function Content() {
  const { data, status, send, submit } = useOps('content');
  const [item, edit] = useState({});
  const kinds = {
    banner: 'Banner',
    news: 'Tin tức',
    brand: 'Logo hãng',
    branch: 'Chi nhánh lái thử',
    contact: 'Điện thoại, Zalo, Messenger',
    fees: 'Chi phí lăn bánh',
  };
  return (
    <>
      {status}
      <p>
        Logo dùng đúng tên hãng trong kho. Chi nhánh dùng tên, địa chỉ và liên kết bản đồ. Với chi phí lăn
        bánh, nhập khu vực vào tiêu đề, nhập phần trăm và phí cố định cách nhau bằng dấu phẩy vào nội dung.
      </p>
      <form key={item._id || 'new'} onSubmit={submit('content', 'post', { id: item._id }, () => edit({}))}>
        <Field name="kind" label="Loại" options={kinds} value={item.kind} />
        <Field name="title" label="Tiêu đề" maxLength="120" value={item.title} />
        <Field name="country" label="Quốc gia của hãng" maxLength="80" optional value={item.country} />
        <Field name="models" label="Dòng xe của hãng" maxLength="350" optional value={item.models} />
        <Field name="body" type="textarea" maxLength="3000" label="Nội dung" optional value={item.body} />
        <Field name="link" label="Liên kết HTTPS hoặc đường dẫn nội bộ" optional value={item.link} />
        <Field
          name="image"
          label="Ảnh · tối đa 500 KB"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          optional
        />
        <button>{item._id ? 'Cập nhật và đăng' : 'Đăng mới'}</button>
        {item._id && (
          <button type="button" onClick={() => edit({})}>
            Hủy chỉnh sửa
          </button>
        )}
      </form>
      <Rows list={data}>
        {(r) => (
          <>
            {kinds[r.kind]} · <b>{r.title}</b>
            {r.image && <img src={r.image} alt="" />}
            <button
              onClick={() => {
                edit(r);
                window.scrollTo(0, 0);
              }}
            >
              Sửa
            </button>
            <button onClick={() => send('content/' + r._id, { visible: !r.visible })}>
              {r.visible ? 'Ẩn' : 'Hiện'}
            </button>
          </>
        )}
      </Rows>
    </>
  );
}
const sections = {
  calendar: ['Lịch lái thử', Calendar],
  crm: ['Chăm sóc khách', CRM],
  chat: ['Tin nhắn', Chat],
  fleet: ['Hồ sơ xe và VIN', Fleet],
  holds: ['Giữ xe', Holds],
  posts: ['Duyệt bài', Posts],
  content: ['Nội dung', Content],
  vouchers: ['Mã giảm giá', Vouchers],
  staff: ['Nhân viên', Staff],
  audit: ['Nhật ký', Audit],
};
export default function Operations() {
  const { section } = useParams();
  const { data, status } = useOps('summary?days=7');
  if (!data) return <main className="container py-4">{status}</main>;
  const allowed = Object.keys(sections).filter(
    (key, i) => data.role === 'admin' || i < (data.role === 'sales' ? 3 : 8),
  );
  const active = allowed.includes(section) ? section : allowed[0];
  const [label, Panel] = sections[active];
  return (
    <main className="ops container py-4">
      <nav>
        {allowed.map((k) => (
          <Link className={k === active ? 'current' : ''} key={k} to={'/admin/ops/' + k}>
            {sections[k][0]}
          </Link>
        ))}
      </nav>
      <h2>{label}</h2>
      <Panel />
    </main>
  );
}
