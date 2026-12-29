import { tr } from './Display';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Field, Rows, useOps, when, amount } from './OpsUI';
import { Fleet, Holds } from './Fleet';

const roles = {
  moderator: tr('Kiểm duyệt viên', 'Moderator'),
  sales: tr('Tư vấn viên', 'Advisor'),
  manager: tr('Quản lý', 'Manager'),
};
function Staff() {
  const { data, status, send, submit } = useOps('staff');
  return (
    <>
      {status}
      <form onSubmit={submit('staff')}>
        <Field name="username" label={tr('Tên đăng nhập', 'Username')} minLength="3" />
        <Field
          type="password"
          autoComplete="new-password"
          name="password"
          label={tr('Mật khẩu · tối thiểu 10 ký tự', 'Password · at least 10 characters')}
          minLength="10"
        />
        <Field name="role" label={tr('Quyền', 'Role')} options={roles} />
        <button>{tr('Tạo nhân viên', 'Create staff account')}</button>
      </form>
      <Rows list={data}>
        {(u) => (
          <>
            <b>{u.username}</b> · {roles[u.role] || tr('Quản trị viên', 'Administrator')}
            {roles[u.role] && (
              <>
                <button onClick={() => send('staff/' + u._id, { role: u.role, disabled: !u.disabled })}>
                  {u.disabled ? tr('Mở khóa', 'Unlock') : tr('Khóa', 'Lock')}
                </button>
                {Object.entries(roles)
                  .filter(([key]) => key !== u.role)
                  .map(([role, label]) => (
                    <button
                      key={role}
                      onClick={() =>
                        window.confirm(tr('Đổi quyền nhân viên?', 'Change staff role?')) &&
                        send('staff/' + u._id, { role, disabled: !!u.disabled })
                      }
                    >
                      {tr('Chuyển sang', 'Switch to')} {label}
                    </button>
                  ))}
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
        {tr('Tháng', 'Month')}
        <input type="month" value={month} onChange={(e) => set(e.target.value)} />
      </label>
      <Link to="/admin/inquiries">
        {tr('Cập nhật lịch trong Yêu cầu →', 'Manage schedule in Requests →')}
      </Link>
      {status}
      <Rows list={data}>
        {(r) => (
          <>
            <b>
              {r.preferredDate} · {r.slot || tr('Chưa chọn giờ', 'Time not selected')} · {r.branch}
            </b>
            <p>
              {r.target?.name} · {r.name} · {r.phone} ·{' '}
              {
                {
                  new: tr('Mới', 'New'),
                  contacted: tr('Đã liên hệ', 'Contacted'),
                  scheduled: tr('Đã hẹn', 'Scheduled'),
                  closed: tr('Đã đóng', 'Closed'),
                }[r.status]
              }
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
        {tr('Khách hàng', 'Customers')}
        <select value={id} onChange={(e) => set(e.target.value)}>
          <option value="">{tr('Tất cả khách', 'All customers')}</option>
          {customers.data?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name || c.username} · {c.email}
            </option>
          ))}
        </select>
      </label>
      {id && (
        <form key={id} onSubmit={submit('notes', 'post', { customer: id })}>
          <Field
            name="text"
            type="textarea"
            label={tr('Ghi chú nội bộ', 'Internal notes')}
            maxLength="1000"
          />
          <Field name="due" type="date" label={tr('Ngày cần liên hệ', 'Follow-up date')} optional />
          <button>{tr('Lưu ghi chú', 'Save note')}</button>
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
                {tr('Hẹn', 'Due')} {r.due}{' '}
                <button onClick={() => send('notes/' + r._id, { done: !r.done })}>
                  {r.done ? tr('Đã xong · Mở lại', 'Done · Reopen') : tr('Đánh dấu xong', 'Mark as done')}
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
        {tr('Hội thoại', 'Conversations')}
        <select value={id} onChange={(e) => set(e.target.value)}>
          <option value="">{tr('Chọn khách hàng', 'Choose customer')}</option>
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
            <Field name="text" type="textarea" label={tr('Trả lời', 'Reply')} maxLength="1000" />
            <button>{tr('Gửi', 'Send')}</button>
          </form>
        </>
      )}
    </>
  );
}
function Posts({ role }) {
  const [stage, set] = useState('pending'),
    [page, go] = useState(1);
  const { data, status, send, busy } = useOps('posts?status=' + stage + '&page=' + page);
  const cars = useOps('/api/customer/catalog');
  const tabs = {
    pending: tr('Chờ duyệt', 'Pending'),
    approved: tr('Đã đăng', 'Published'),
    reported: tr('Chờ thu phí', 'Fee pending'),
    revision: tr('Cần báo lại giá', 'Check price'),
    sold: tr('Đã thu phí', 'Fees received'),
    rejected: tr('Đã ẩn', 'Rejected'),
  };
  function change(p, next) {
    const pay = next === 'sold';
    if (
      pay &&
      !window.confirm(
        tr(
          'Đã kiểm tra giao dịch và nhận đủ phí sàn ',
          'Have you verified the sale and received the full fee of ',
        ) +
          amount(p.feeAmount) +
          '?',
      )
    )
      return;
    send('posts/' + p._id, { status: next, salePrice: p.salePrice, feeReceived: pay });
  }
  return (
    <>
      <div className="post-tabs">
        {Object.entries(tabs)
          .filter(([key]) => role !== 'moderator' || ['pending', 'approved', 'rejected'].includes(key))
          .map(([key, label]) => (
            <button
              key={key}
              aria-pressed={stage === key}
              onClick={() => {
                set(key);
                go(1);
              }}
            >
              {label}
            </button>
          ))}
      </div>
      {status}
      {stage === 'reported' && (
        <p>
          {tr(
            'Đối chiếu giá chốt và khoản phí thực nhận trước khi xác nhận. Thao tác này chỉ ghi sổ, không tự thu tiền.',
            'Verify the sale price and receipt before confirming. This records payment without charging the seller.',
          )}
        </p>
      )}
      <Rows list={data?.slice(0, 30)}>
        {(p) => (
          <>
            <h3>
              {p.title || cars.data?.find((c) => c._id === p.product)?.name || tr('Đánh giá', 'Review')}
            </h3>
            <p>
              {p.author} · {p.rating ? p.rating + tr(' sao', ' stars') : amount(p.price)}{' '}
              {p.phone && <a href={'tel:' + p.phone}>{p.phone}</a>}
            </p>
            {p.photo && <img src={p.photo} alt={p.title || tr('Ảnh đính kèm', 'Attached photo')} />}
            {p.kind === 'listing' && (
              <p>{[p.year, p.km != null ? p.km + ' km' : '', p.location].filter(Boolean).join(' · ')}</p>
            )}
            <p>{p.body}</p>
            {p.salePrice ? (
              <div className="fee-statement">
                <span>
                  {tr('Giá chốt', 'Final price')} <b>{amount(p.salePrice)}</b>
                </span>
                <span>
                  {tr('Phí sàn 2%', 'Platform fee 2%')} <b>{amount(p.feeAmount)}</b>
                </span>
                <span>
                  {tr('Người bán nhận', 'Seller net')} <b>{amount(p.sellerNet)}</b>
                </span>
                {p.feePaidAt && (
                  <span>
                    {p.feePaidBy} · {new Date(p.feePaidAt).toLocaleString()}
                  </span>
                )}
              </div>
            ) : (
              p.feePercent === 2 && (
                <p>
                  {tr('Phí sàn dự kiến 2%', 'Estimated fee 2%')} · {amount(Math.round(p.price / 50))}
                </p>
              )
            )}
            {stage === 'pending' && (
              <button disabled={busy} onClick={() => change(p, 'approved')}>
                {tr('Duyệt đăng', 'Approve')}
              </button>
            )}
            {['pending', 'approved'].includes(stage) && (
              <button disabled={busy} onClick={() => change(p, 'rejected')}>
                {stage === 'pending' ? tr('Từ chối', 'Reject') : tr('Ẩn bài', 'Hide post')}
              </button>
            )}
            {stage === 'reported' && (
              <>
                <button disabled={busy} onClick={() => change(p, 'sold')}>
                  {tr('Xác nhận đã thu phí', 'Confirm fee received')}
                </button>
                <button disabled={busy} onClick={() => change(p, 'revision')}>
                  {tr('Yêu cầu báo lại giá', 'Ask seller to correct price')}
                </button>
              </>
            )}
          </>
        )}
      </Rows>
      {(page > 1 || data?.length > 30) && (
        <div>
          <button disabled={page === 1} onClick={() => go(page - 1)}>
            ← {tr('Trước', 'Previous')}
          </button>
          {page}
          <button disabled={!data || data.length <= 30} onClick={() => go(page + 1)}>
            {tr('Sau', 'Next')} →
          </button>
        </div>
      )}
    </>
  );
}
function Vouchers() {
  const { data, status, send, submit } = useOps('vouchers');
  return (
    <>
      {status}
      <form onSubmit={submit('vouchers')}>
        <Field name="code" label={tr('Mã giảm giá', 'Promo code')} />
        <Field name="discount" label={tr('Giảm (đồng)', 'Discount (VND)')} min="1" type="number" />
        <Field name="expires" type="date" label={tr('Ngày cuối áp dụng', 'Valid through')} />
        <button>{tr('Tạo mã', 'Create code')}</button>
      </form>
      <Rows list={data}>
        {(r) => (
          <>
            <b>{r.code}</b> · {amount(r.discount)} · {when(r.expires)}{' '}
            <button onClick={() => send('vouchers/' + r._id, { active: !r.active })}>
              {r.active ? tr('Tắt', 'Disable') : tr('Bật', 'Enable')}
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
    news: tr('Tin tức', 'News'),
    brand: tr('Logo hãng', 'Brand logo'),
    branch: tr('Chi nhánh lái thử', 'Test drive branch'),
    contact: tr('Điện thoại, Zalo, Messenger', 'Phone, Zalo, Messenger'),
    fees: tr('Chi phí lăn bánh', 'On-road costs'),
  };
  return (
    <>
      {status}
      <p>
        {tr(
          'Logo dùng đúng tên hãng trong kho. Chi nhánh dùng tên, địa chỉ và liên kết bản đồ. Với chi phí lăn bánh, nhập khu vực vào tiêu đề, nhập phần trăm và phí cố định cách nhau bằng dấu phẩy vào nội dung.',
          'Use the exact brand name for logos. Enter name, address and map link for branches. For on-road costs use the region as title and separate the rate and fixed fee with a comma in the body.',
        )}
      </p>
      <form key={item._id || 'new'} onSubmit={submit('content', 'post', { id: item._id }, () => edit({}))}>
        <Field name="kind" label={tr('Loại', 'Type')} options={kinds} value={item.kind} />
        <Field name="title" label={tr('Tiêu đề', 'Title')} maxLength="120" value={item.title} />
        <Field
          name="country"
          label={tr('Quốc gia của hãng', 'Brand country')}
          maxLength="80"
          optional
          value={item.country}
        />
        <Field
          name="models"
          label={tr('Dòng xe của hãng', 'Models')}
          maxLength="350"
          optional
          value={item.models}
        />
        <Field
          name="body"
          type="textarea"
          maxLength="3000"
          label={tr('Nội dung', 'Body')}
          optional
          value={item.body}
        />
        <Field
          name="link"
          label={tr('Liên kết HTTPS hoặc đường dẫn nội bộ', 'HTTPS link or internal path')}
          optional
          value={item.link}
        />
        <Field
          name="image"
          label={tr('Ảnh · tối đa 500 KB', 'Photo · up to 500 KB')}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          optional
        />
        <button>{item._id ? tr('Cập nhật và đăng', 'Update and publish') : tr('Đăng mới', 'Publish')}</button>
        {item._id && (
          <button type="button" onClick={() => edit({})}>
            {tr('Hủy chỉnh sửa', 'Cancel edit')}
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
              {tr('Sửa', 'Edit')}
            </button>
            <button onClick={() => send('content/' + r._id, { visible: !r.visible })}>
              {r.visible ? tr('Ẩn', 'Hide') : tr('Hiện', 'Show')}
            </button>
          </>
        )}
      </Rows>
    </>
  );
}
const sections = {
  calendar: [tr('Lịch lái thử', 'Test drives'), Calendar],
  crm: [tr('Chăm sóc khách', 'Customer care'), CRM],
  chat: [tr('Tin nhắn', 'Messages'), Chat],
  fleet: [tr('Hồ sơ xe và VIN', 'Vehicle records and VINs'), Fleet],
  holds: [tr('Giữ xe', 'Reservations'), Holds],
  posts: [tr('Duyệt bài', 'Moderation'), Posts],
  content: [tr('Nội dung', 'Content'), Content],
  vouchers: [tr('Mã giảm giá', 'Promo code'), Vouchers],
  staff: [tr('Nhân viên', 'Staff'), Staff],
  audit: [tr('Nhật ký', 'Activity log'), Audit],
};
export default function Operations({ role }) {
  const { section } = useParams();

  const allowed = Object.keys(sections).filter((key, i) =>
    role === 'moderator' ? key === 'posts' : role === 'admin' || i < (role === 'manager' ? 8 : 3),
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
      <Panel role={role} />
    </main>
  );
}
