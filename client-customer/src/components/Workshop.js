import { useContext, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import MyContext from '../contexts/MyContext';
import { tr, english } from './Display';
import { useApi, useData, errorText } from './Portal';
import { Slots } from './VehicleExtras';
import money from '../utils/money';
import './workshop.css';

const sections = {
  part: {
    path: '/parts', title: tr('Phụ tùng ô tô', 'Car parts'),
    intro: tr('Tìm theo tên, mã phụ tùng hoặc dòng xe. Chọn phụ tùng để xem ảnh và đặt mua.',
      'Search by name, part number or car model. Choose a part to view the photo and request a purchase.'),
    action: tr('Đặt mua phụ tùng', 'Request purchase'),
  },
  service: {
    path: '/services', title: tr('Sửa chữa & nâng cấp', 'Repairs & upgrades'),
    intro: tr('Chọn dịch vụ và khung giờ phù hợp. Xưởng sẽ liên hệ để xác nhận lịch tiếp nhận xe.',
      'Choose a service and time. The workshop will contact you to confirm your visit.'),
    action: tr('Đặt lịch xưởng', 'Book a visit'),
  },
  news: {
    path: '/news', title: tr('Tin tức & kinh nghiệm', 'News & guides'),
    intro: tr('Bài viết về chọn xe, chăm sóc xe và những cập nhật từ TPV Auto.',
      'Buying guides, ownership tips and news from TPV Auto.'),
    action: tr('Đọc bài viết', 'Read article'),
  },
};

const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
function localize(row) {
  if (!english) return row;
  return { ...row, title: row.titleEn || row.title, body: row.bodyEn || row.body, topic: row.topicEn || row.topic };
}

function Cover({ row }) {
  const fallback = ['drive-0', 'drive-1', 'drive-2'].includes(row.art) ? row.art : 'drive-2';
  const src = row.image || row.cover || '/auto/' + fallback + '.jpg';
  return <img loading="lazy" className={'ws-cover ws-' + row.kind} src={src} alt={row.title} />;
}

function Price({ row }) {
  if (row.kind === 'news') return null;
  return (
    <strong className="ws-price">
      {row.cover && !row.updatedAt && <small className="d-block">{tr('Giá tham khảo', 'Sample price')}</small>}
      {row.price ? money(row.price) : tr('Đang cập nhật giá', 'Price pending')}
      {row.price && <small>{row.kind === 'service' ? tr(' / dịch vụ', ' / service') : tr(' / sản phẩm', ' / item')}</small>}
    </strong>
  );
}

function Credits() {
  return <a className="ws-credit" href="/api/customer/workshop-photos/credits.html" target="_blank" rel="noreferrer">
    {tr('Ảnh minh họa · Nguồn ảnh', 'Illustrative photos · Credits')} ↗
  </a>;
}

function Cards({ items }) {
  return (
    <div className="ws-grid">
      {items.map((item) => {
        const row = localize(item);
        const section = sections[row.kind];
        return (
          <Link key={row._id} to={section.path + '/' + row._id} className="ws-card">
            <Cover row={row} />
            <div>
              <small>{row.topic || section.title}{row.sku && ' · ' + row.sku}</small>
              <h3>{row.title}</h3>
              <p>{row.models || row.body}</p>
              <Price row={row} />
              <b>{row.kind === 'news' ? section.action : tr('Xem chi tiết', 'View details')} <span aria-hidden="true">↗</span></b>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function WorkshopLinks() {
  const [kind, choose] = useState('part');
  const { data, error, reload } = useData('library/' + kind);
  const section = sections[kind];
  return (
    <section className="tp-section">
      <div className="tp-heading">
        <h2>{tr('Phụ tùng & dịch vụ', 'Parts & services')}</h2>
        <Link to={section.path}>{tr('Xem tất cả', 'View all')} →</Link>
      </div>
      <div className="ws-filters">
        {['part', 'service'].map((key) => (
          <button type="button" key={key} aria-pressed={kind === key} onClick={() => choose(key)}>
            {sections[key].title}
          </button>
        ))}
      </div>
      {error ? <button type="button" onClick={reload}>{tr('Thử lại', 'Retry')}</button>
        : !data ? <p role="status">{tr('Đang tải…', 'Loading…')}</p>
        : data.length ? <Cards items={data.slice(0, 3)} />
        : <p>{tr('Danh mục đang được cập nhật.', 'Catalogue updates are in progress.')}</p>}
      {data?.slice(0, 3).some((r) => r.cover) && <Credits />}
    </section>
  );
}

export function LatestArticles() {
  const { data } = useData('library/news');
  if (!data?.length) return null;
  return (
    <section className="tp-section">
      <div className="tp-heading">
        <h2>{sections.news.title}</h2>
        <Link to="/news">{tr('Xem tất cả', 'View all')} →</Link>
      </div>
      <Cards items={data.slice(0, 3)} />
    </section>
  );
}

function RequestForm({ row }) {
  const api = useApi();
  const { token, customer } = useContext(MyContext);
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  const [receipt, done] = useState('');
  const [quantity, setQuantity] = useState('1');
  const subtotal = row.price * Number(quantity);
  const valid = Number.isInteger(Number(quantity)) && Number(quantity) >= 1 && Number(quantity) <= 99;
  const service = row.kind === 'service';
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  async function send(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!service) data.quantity = Number(data.quantity);
    fail('');
    wait(true);
    try {
      const result = await api('inquiries', 'post', { ...data, type: row.kind, targetId: row._id, expectedPrice: row.price });
      done(result.reference.slice(0, 8).toUpperCase());
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  if (receipt) return (
    <section className="ws-receipt" role="status">
      <h2>{tr('Đã nhận yêu cầu', 'Request received')} · {receipt}</h2>
      <p>{row.title} · {money(subtotal)}</p>
      <p>{tr('Hãy lưu mã này. Nhân viên sẽ gọi lại để xác nhận.', 'Save this code. Our team will call you to confirm.')}</p>
      {token && <Link to="/requests">{tr('Theo dõi yêu cầu', 'Track request')} →</Link>}
    </section>
  );
  return (
    <form className="tp-form ws-form" onSubmit={send}>
      <div className="wide">
        <h2>{sections[row.kind].action}</h2>
        {service
          ? tr('Lịch hẹn có hiệu lực khi xưởng xác nhận.', 'Appointments require workshop confirmation.')
          : tr('Đại lý sẽ gọi xác nhận phụ tùng phù hợp và tình trạng còn hàng. Bạn chưa cần thanh toán.', 'The dealer will confirm fitment and availability. No payment is taken now.')}
      </div>
      <label>{tr('Họ tên *', 'Name *')}
        <input name="name" autoComplete="name" defaultValue={customer?.name} maxLength={80} required />
      </label>
      <label>{tr('Số điện thoại *', 'Phone *')}
        <input name="phone" type="tel" autoComplete="tel" defaultValue={customer?.phone} maxLength={24} required />
      </label>
      <label className={service ? 'wide' : ''}>{tr('Dòng xe và năm sản xuất *', 'Car model and year *')}
        <input name="vehicle" placeholder="Mazda CX-5 2022" required maxLength={120} />
      </label>
      {service ? <Slots today={today} service /> : (
        <label>{tr('Số lượng *', 'Quantity *')}
          <input type="number" min={1} max={99} name="quantity" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </label>
      )}
      <label className="wide">{tr('Ghi chú', 'Notes')}
        <textarea name="note" rows="3" maxLength={500} />
      </label>
      <div className="wide ws-total">
        <span>{service ? tr('Giá dịch vụ', 'Service price') : tr('Tạm tính', 'Subtotal')}</span>
        <strong>{valid ? money(subtotal) : '—'}</strong>
      </div>
      {error && <div className="wide text-danger" role="alert">{error}</div>}
      <button className="wide tp-btn" disabled={busy}>{busy ? tr('Đang gửi…', 'Sending…') : service ? tr('Gửi lịch hẹn', 'Request appointment') : tr('Gửi đơn đặt mua', 'Send purchase request')}</button>
    </form>
  );
}

function Detail({ item }) {
  const row = localize(item);
  const article = row.kind === 'news';
  const body = (
    <>
      <small className="ws-topic">{row.topic || sections[row.kind].title}{row.sku && ' · ' + row.sku}</small>
      <h1>{row.title}</h1>
      {article && row.createdAt && <time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleDateString(english ? 'en-GB' : 'vi-VN')}</time>}
      {article && <Cover row={row} />}
      <Price row={row} />
      {row.models && !article && <p>{tr('Dòng xe phù hợp', 'Compatible models')} · {row.models}</p>}
      <div className="ws-text">{row.body}</div>
      {row.link && <a className="ws-source" href={row.link} target="_blank" rel="noreferrer">{tr('Xem nguồn tham khảo', 'View source')} ↗</a>}
    </>
  );
  if (article) return (
    <article className="ws-story">
      {body}
      <hr />
      <Link to="/news">← {tr('Tất cả bài viết', 'All articles')}</Link>
    </article>
  );
  return (
    <div className="ws-detail">
      <section><Cover row={row} />{body}{row.cover && <Credits />}</section>
      {row.price > 0 && <RequestForm row={row} />}
    </div>
  );
}

export default function Workshop({ kind }) {
  const { id } = useParams();
  const section = sections[kind];
  const { data, error, reload } = useData('library/' + kind + (id ? '/' + id : ''));
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const topic = params.get('topic') || '';
  const list = !id && data ? data : [];
  const topics = new Map(list.filter((r) => r.topic).map((r) => [r.topic, localize(r).topic]));
  // Keep shared filter links usable after a language change.
  const selected = list.find((r) => topic && (r.topic === topic || r.topicEn === topic))?.topic || '';
  const term = fold(query.trim());
  const filtered = list.filter((r) => (!selected || selected === r.topic) &&
    fold([r.title, r.titleEn, r.topic, r.topicEn, r.sku, r.models, r.body, r.bodyEn].join(' ')).includes(term));
  function change(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  return (
    <main className="tp-page tp-wrap workshop">
      <nav className="ws-nav" aria-label={tr('Chuyên mục', 'Sections')}>
        {Object.entries(sections).map(([key, s]) => (
          <Link key={key} to={s.path} aria-current={kind === key ? 'page' : undefined}>{s.title}</Link>
        ))}
      </nav>
      {error ? <p role="alert">{error} <button onClick={reload}>{tr('Thử lại', 'Retry')}</button></p>
        : !data ? <p role="status">{tr('Đang tải…', 'Loading…')}</p>
        : id ? <Detail item={data} key={id} /> : (
          <>
            <div className="ws-heading">
              <div><h1>{section.title}</h1><p>{section.intro}</p></div>
              <input type="search" value={query} onChange={(e) => change('q', e.target.value)}
                aria-label={tr('Tìm kiếm', 'Search')} placeholder={tr('Tìm kiếm trong ', 'Search ') + section.title.toLowerCase()} />
            </div>
            <div className="ws-filters">
              {['', ...topics.keys()].map((t) => (
                <button key={t} aria-pressed={t === selected} onClick={() => change('topic', t)}>
                  {topics.get(t) || tr('Tất cả', 'All')}
                </button>
              ))}
            </div>
            {kind === 'news' && !list.length ? (
              <p role="status">{tr('Chưa có bài viết được đăng.', 'No articles have been published yet.')}</p>
            ) : filtered.length ? <Cards items={filtered} /> : (
              <p role="status">{tr('Chưa có nội dung phù hợp.', 'No matches found.')} <Link to={section.path}>{tr('Xóa bộ lọc', 'Clear filters')}</Link></p>
            )}
            {filtered.some((entry) => entry.cover) && <Credits />}
          </>
        )}
    </main>
  );
}
