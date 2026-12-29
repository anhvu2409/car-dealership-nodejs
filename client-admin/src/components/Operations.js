import { tr } from './Display';
import { useEffect, useState } from 'react';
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
              {r.type === 'service' ? tr('Xưởng', 'Workshop') : tr('Lái thử', 'Test drive')} ·{' '}
              {r.preferredDate} · {r.slot || tr('Chưa chọn giờ', 'Time not selected')} · {r.branch}
            </b>
            <p>
              {r.target?.name} {r.vehicle && ' · ' + r.vehicle} · {r.name} · {r.phone} ·{' '}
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
const fixedKinds = { parts: 'part', services: 'service', news: 'news' };

function PhotoInput({ item, catalogue }) {
  const [file, pick] = useState();
  const [url, preview] = useState('');
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  const src = (file && url) || item.image || item.cover;
  return (
    <div className="publish-photo">
      {src && <img src={src} alt={tr('Xem trước ảnh', 'Image preview')} />}
      <Field
        name="image"
        label={tr('Ảnh · tối đa 500 KB', 'Photo · up to 500 KB')}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        optional={!catalogue || Boolean(item.image || item.cover)}
        onChange={(e) => pick(e.target.files[0])}
      />
    </div>
  );
}

function Content({ section }) {
  const fixed = fixedKinds[section];
  const [revision, reset] = useState(0);
  const { data, status, send, submit, busy } = useOps('content');
  const [item, edit] = useState({});
  const [kind, setKind] = useState(fixed || 'banner');
  const [filter, setFilter] = useState(fixed || '');
  const catalogue = kind === 'part' || kind === 'service';
  const publication = catalogue || kind === 'news';
  function choose(row = {}) {
    edit(row);
    setKind(row.kind || fixed || 'banner');
    reset((n) => n + 1);
  }
  const kinds = {
    banner: 'Banner',
    news: tr('Tin tức & bài viết', 'News & articles'),
    part: tr('Phụ tùng', 'Parts'),
    service: tr('Sửa chữa & nâng cấp', 'Repairs & upgrades'),
    brand: tr('Logo hãng', 'Brand logo'),
    branch: tr('Chi nhánh & xưởng', 'Branch & workshop'),
    contact: tr('Điện thoại, Zalo, Messenger', 'Phone, Zalo, Messenger'),
    fees: tr('Chi phí lăn bánh', 'On-road costs'),
  };
  return (
    <>
      {status}
      {fixed ? <p>{kind === 'news'
        ? tr('Soạn bài, lưu nháp hoặc đăng lên trang Tin tức. Chỉ bài đã đăng mới hiển thị cho khách.', 'Write, save a draft or publish. Only published articles appear in News.')
        : tr('Đăng ảnh và giá theo đồng Việt Nam. Giá hiển thị trên danh sách và trang chi tiết.', 'Add a photo and a price in VND. Prices appear in the list and on the detail page.')}</p> : <p>
        {tr(
          'Logo dùng đúng tên hãng trong kho. Chi nhánh dùng tên, địa chỉ và liên kết bản đồ. Với chi phí lăn bánh, nhập khu vực vào tiêu đề, nhập phần trăm và phí cố định cách nhau bằng dấu phẩy vào nội dung.',
          'Use the exact brand name for logos. Enter name, address and map link for branches. For on-road costs use the region as title and separate the rate and fixed fee with a comma in the body.',
        )}
      </p>}
      <form key={revision} className={publication ? 'publish-form' : undefined} onSubmit={submit('content', 'post', { id: item._id }, () => {
        setFilter(kind);
        choose();
      })}>
        {fixed ? <input type="hidden" name="kind" value={fixed} /> : <Field name="kind" label={tr('Loại', 'Type')} value={kind}
          options={item._id ? { [kind]: kinds[kind] } : kinds}
          onChange={(e) => setKind(e.target.value)} />}
        {publication && (
          <Field name="topic" label={tr('Chuyên mục', 'Category')} value={item.topic} maxLength="60"
            placeholder={kind === 'service' ? tr('Sửa chữa, Nâng cấp…', 'Repair, Upgrades…') : tr('Nhóm nội dung', 'Topic')} />
        )}
        {kind === 'part' && (
          <Field name="sku" label={tr('Mã phụ tùng', 'Part number')} maxLength="60" optional value={item.sku} />
        )}
        {catalogue && (
          <Field name="price" label={tr('Giá niêm yết (₫)', 'List price (VND)')}
            type="number" step="1" min="1" max="1000000000000" value={item.price} />
        )}
        <Field name="title" label={tr('Tiêu đề', 'Title')} maxLength="120" value={item.title} />
        {kind === 'brand' && <Field
          name="country"
          label={tr('Quốc gia của hãng', 'Brand country')}
          maxLength="80"
          optional
          value={item.country}
        />}
        {(kind === 'brand' || catalogue) && <Field
          name="models"
          label={catalogue ? tr('Dòng xe phù hợp', 'Compatible vehicles') : tr('Dòng xe của hãng', 'Models')}
          maxLength="350"
          optional
          value={item.models}
        />}
        <Field
          name="body"
          type="textarea"
          style={kind === 'news' ? { minHeight: 240 } : undefined}
          maxLength={kind === 'news' ? 20000 : 3000}
          label={tr('Nội dung', 'Body')}
          optional={!publication}
          value={item.body}
        />
        {publication && (
          <details style={{ width: '100%' }}>
            <summary>{tr('Bản tiếng Anh (tùy chọn)', 'English translation (optional)')}</summary>
            <Field name="topicEn" label="Category" maxLength="60" optional value={item.topicEn} />
            <Field name="titleEn" label="Title" maxLength="120" optional value={item.titleEn} />
            <Field name="bodyEn" type="textarea" label="Body" maxLength={kind === 'news' ? 20000 : 3000} optional value={item.bodyEn} />
          </details>
        )}
        <Field
          name="link"
          label={tr('Liên kết HTTPS hoặc đường dẫn nội bộ', 'HTTPS link or internal path')}
          optional
          value={item.link}
        />
        <PhotoInput item={item} catalogue={catalogue} />
        {kind === 'news' && (
          <Field name="publicationState" label={tr('Trạng thái bài viết', 'Article status')}
            options={{ draft: tr('Bản nháp', 'Draft'), published: tr('Đăng công khai', 'Publish') }}
            value={item.visible ? 'published' : 'draft'} />
        )}
        <button disabled={busy}>{kind === 'news'
          ? tr('Lưu bài viết', 'Save article')
          : item._id ? tr('Cập nhật và đăng', 'Update and publish') : tr('Đăng mới', 'Publish')}</button>
        {item._id && (
          <button type="button" onClick={() => choose()}>
            {tr('Hủy chỉnh sửa', 'Cancel edit')}
          </button>
        )}
      </form>
      {!fixed && <label>
        {tr('Lọc nội dung', 'Filter content')}
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">{tr('Tất cả', 'All')}</option>
          {Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>}
      <Rows list={data?.filter((row) => !filter || row.kind === filter)}>
        {(r) => (
          <>
            {kinds[r.kind]} · <b>{r.title}</b>
            {r.topic && ' · ' + r.topic}
            {r.sku && ' · ' + r.sku}
            {r.price && ' · ' + amount(r.price)}
            {!r.visible && <strong> · {r.kind === 'news' ? tr('Bản nháp', 'Draft') : tr('Đang ẩn', 'Hidden')}</strong>}
            {(r.image || r.cover) && <img src={r.image || r.cover} alt="" />}
            {r.visible && Object.keys(fixedKinds).some((s) => fixedKinds[s] === r.kind) && (
              <a href={'/' + Object.keys(fixedKinds).find((s) => fixedKinds[s] === r.kind) + '/' + r._id}
                target="_blank" rel="noreferrer">{tr('Xem trên web', 'View live')} ↗</a>
            )}
            <button
              onClick={() => {
                choose(r);
                window.scrollTo(0, 0);
              }}
            >
              {tr('Sửa', 'Edit')}
            </button>
            <button disabled={busy} onClick={() => send('content/' + r._id, { visible: !r.visible })}>
              {r.visible ? tr('Ẩn', 'Hide') : r.kind === 'news' ? tr('Đăng bài', 'Publish article') : tr('Hiện', 'Show')}
            </button>
          </>
        )}
      </Rows>
    </>
  );
}
const sections = {
  calendar: [tr('Lịch hẹn', 'Appointments'), Calendar],
  crm: [tr('Chăm sóc khách', 'Customer care'), CRM],
  chat: [tr('Tin nhắn', 'Messages'), Chat],
  fleet: [tr('Hồ sơ xe và VIN', 'Vehicle records and VINs'), Fleet],
  holds: [tr('Giữ xe', 'Reservations'), Holds],
  posts: [tr('Duyệt bài', 'Moderation'), Posts],
  parts: [tr('Phụ tùng', 'Parts'), Content],
  services: [tr('Dịch vụ & nâng cấp', 'Services & upgrades'), Content],
  news: [tr('Bài viết', 'Articles'), Content],
  content: [tr('Nội dung', 'Content'), Content],
  vouchers: [tr('Mã giảm giá', 'Promo code'), Vouchers],
  staff: [tr('Nhân viên', 'Staff'), Staff],
  audit: [tr('Nhật ký', 'Activity log'), Audit],
};
export default function Operations({ role }) {
  const { section } = useParams();

  const allowed = Object.keys(sections).filter((key) => {
    if (role === 'admin') return true;
    if (role === 'manager') return !['staff', 'audit'].includes(key);
    if (role === 'moderator') return key === 'posts';
    return ['calendar', 'crm', 'chat'].includes(key);
  });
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
      <Panel key={active} role={role} section={active} />
    </main>
  );
}
