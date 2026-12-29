import { tr } from './Display';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useShowroom, Icon } from './Showroom';
import { useApi, useData, errorText, readFile } from './Portal';
import money from '../utils/money';
import './market.css';

const states = {
  pending: tr('Chờ duyệt', 'In review'),
  approved: tr('Đang hiển thị', 'Published'),
  rejected: tr('Không được duyệt hoặc đã ẩn', 'Rejected or hidden'),
  reported: tr('Đã báo bán · Chờ xác nhận thu phí', 'Sale reported · Fee pending'),
  revision: tr('Cần xác nhận lại giá bán', 'Check final sale price'),
  sold: tr('Đã bán · Đã thu phí', 'Sold · Fee received'),
};
export function FeeFields({ listing }) {
  const [value, set] = useState(listing?.salePrice ?? listing?.price ?? '');
  const price = Number(value),
    fee = Math.round(price / 50);
  return (
    <>
      <label>
        {listing
          ? tr('Giá chốt thực tế (₫)', 'Final sale price (VND)')
          : tr('Giá rao bán (₫)', 'Asking price (VND)')}
        <input
          name={listing ? 'salePrice' : 'price'}
          type="number"
          required
          min="1"
          max="1000000000000"
          step="1"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="market-fee" aria-live="polite">
        <span>
          {tr('Phí sàn 2%', 'Marketplace fee 2%')}
          <b>{price > 0 ? money(fee) : '—'}</b>
        </span>
        <span>
          {tr('Bạn nhận dự kiến', 'Estimated proceeds')}
          <b>{price > 0 ? money(price - fee) : '—'}</b>
        </span>
      </div>
      <label className="market-agree">
        <input name="acceptFee" type="checkbox" required />
        {tr(
          'Tôi đồng ý trả phí sàn 2% trên giá chốt khi bán thành công. Không thu phí đăng bài.',
          'I agree to pay 2% of the final sale price when sold. Posting is free.',
        )}
      </label>
    </>
  );
}
function Publish({ product, onSuccess }) {
  const api = useApi();
  const [error, fail] = useState(''),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    wait(true);
    fail('');
    try {
      const values = Object.fromEntries(new FormData(form));
      values.photo = await readFile(values.photo);
      await api('posts', 'post', {
        ...values,
        kind: product ? 'review' : 'listing',
        product,
        acceptFee: values.acceptFee === 'on',
      });
      form.reset();
      onSuccess();
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={submit} className={product ? '' : 'market-form'}>
      {product ? (
        <label>
          {tr('Điểm đánh giá', 'Rating')}
          <select name="rating">
            {[5, 4, 3, 2, 1].map((i) => (
              <option key={i} value={i}>
                {i} {tr('sao', 'stars')}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <h2>{tr('Đăng bán xe cũ', 'List your used car')}</h2>
          <p>
            {tr(
              'Tin chỉ hiện công khai sau khi được duyệt. Khi bán xong, vào Tin của tôi để báo giá chốt.',
              'Listings appear after approval. Report your final sale price under My posts.',
            )}
          </p>
          <label>
            {tr('Hãng, tên xe và phiên bản', 'Make, model and trim')}
            <input name="title" placeholder="Toyota Vios 1.5G" maxLength="120" required />
          </label>
          <div className="market-pair">
            <label>
              {tr('Năm sản xuất', 'Model year')}
              <input name="year" type="number" min="1950" max={new Date().getFullYear() + 1} required />
            </label>
            <label>
              {tr('Số km đã đi', 'Mileage (km)')}
              <input name="km" type="number" min="0" max="5000000" required />
            </label>
            <label>
              {tr('Tỉnh, thành phố', 'City or province')}
              <input name="location" maxLength={80} required />
            </label>
            <label>
              {tr('Số điện thoại công khai', 'Public phone number')}
              <input name="phone" type="tel" required maxLength="16" placeholder="0901234567" />
            </label>
          </div>
        </>
      )}
      <label>
        {product
          ? tr('Chia sẻ trải nghiệm lái', 'Share your driving experience')
          : tr('Tình trạng, lịch sử bảo dưỡng và trang bị', 'Condition, service history and equipment')}
        <textarea rows={4} name="body" required maxLength={1500} />
      </label>
      <label>
        {tr('Ảnh minh họa · tối đa 500 KB', 'Photo · up to 500 KB')}
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
      </label>
      {!product && <FeeFields />}
      {error && <p role="alert">{error}</p>}
      <button className="tp-btn" disabled={busy}>
        {busy ? tr('Đang gửi…', 'Submitting…') : tr('Gửi duyệt', 'Submit for review')}
      </button>
    </form>
  );
}
export function Posts({ product }) {
  const { signedIn } = useShowroom(),
    posts = useData('posts?product=' + product);
  const [sent, done] = useState(false);
  return (
    <section className="hub inset">
      <h2>{tr('Đánh giá xe', 'Reviews')}</h2>
      {sent ? (
        <p role="status">{tr('Đã gửi đánh giá để duyệt.', 'Review submitted for approval.')}</p>
      ) : signedIn ? (
        <details>
          <summary>{tr('Viết đánh giá', 'Write a review')}</summary>
          <Publish product={product} onSuccess={() => done(true)} />
        </details>
      ) : (
        <Link to="/login">{tr('Đăng nhập để đánh giá', 'Sign in to review')}</Link>
      )}
      {posts.error && <p role="alert">{posts.error}</p>}
      <div className="post-list">
        {posts.data?.map((p) => (
          <article key={p._id}>
            {p.photo && <img loading="lazy" src={p.photo} alt={tr('Ảnh đánh giá', 'Review photo')} />}
            <b>
              {'★'.repeat(p.rating)} · {p.author}
            </b>
            <p>{p.body}</p>
          </article>
        ))}
      </div>
      {posts.data?.length === 0 && <p>{tr('Chưa có đánh giá.', 'No reviews yet.')}</p>}
    </section>
  );
}
function MyPost({ post: p, reload }) {
  const api = useApi(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false);
  async function update(salePrice) {
    if (busy) return;
    const sale = salePrice !== undefined;
    if (
      !window.confirm(
        sale
          ? tr(
              'Báo đã bán và ẩn tin khỏi chợ xe?',
              'Report sale and remove this listing from the marketplace?',
            )
          : tr('Gỡ bài này?', 'Remove this post?'),
      )
    )
      return;
    wait(true);
    fail('');
    try {
      await api(
        'posts/' + p._id + (sale ? '/sale' : ''),
        sale ? 'post' : 'delete',
        sale ? { salePrice, acceptFee: true } : undefined,
      );
      reload();
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <article className="market-record">
      <strong>{p.title || p.body.slice(0, 90)}</strong>
      <p>
        {states[p.status]} {p.price ? ' · ' + money(p.price) : ''}
      </p>
      {p.salePrice && (
        <p>
          {tr('Giá chốt', 'Sale price')} {money(p.salePrice)} · {tr('Phí sàn', 'Fee')} {money(p.feeAmount)} ·{' '}
          {tr('Còn lại', 'Net')} {money(p.sellerNet)}
        </p>
      )}
      {p.kind === 'listing' && ['approved', 'revision'].includes(p.status) && (
        <details key={p.status}>
          <summary>{tr('Báo đã bán', 'Report sale')}</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update(Number(new FormData(e.currentTarget).get('salePrice')));
            }}
          >
            <FeeFields listing={p} />
            <button className="tp-btn" disabled={busy}>
              {tr('Xác nhận giá chốt', 'Confirm final price')}
            </button>
          </form>
        </details>
      )}
      {['approved', 'pending', 'rejected'].includes(p.status) && (
        <button disabled={busy} onClick={() => update()}>
          {tr('Gỡ bài', 'Remove post')}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </article>
  );
}

export default function Market() {
  const { signedIn } = useShowroom();
  const [params, navigate] = useSearchParams();
  const mine = params.has('mine'),
    publish = !mine && params.has('post');
  const [sent, setSent] = useState(false);
  const page = Math.max(1, Math.min(100000, parseInt(params.get('page'), 10) || 1));
  const filters = { q: params.get('q') || '', max: params.get('max') || '' };
  const path = mine
    ? signedIn
      ? 'my-posts?page=' + page
      : null
    : publish
      ? null
      : 'posts?' + new URLSearchParams({ ...filters, page });
  const { data, error, reload } = useData(path);
  const size = mine ? 20 : 12;
  const pageTo = (n) => {
    const next = new URLSearchParams(params);
    next.set('page', n);
    setSent(false);
    navigate(next);
    window.scrollTo(0, 0);
  };
  return (
    <main className="tp-wrap tp-page">
      <section className="hub inset market">
        <div className="market-heading">
          <h1>{tr('Chợ xe cũ', 'Used cars')}</h1>
          <nav>
            <Link aria-current={!publish && !mine ? 'page' : undefined} to="/market">
              {tr('Mua xe cũ', 'Browse cars')}
            </Link>
            <Link aria-current={publish ? 'page' : undefined} to="/market?post=1">
              {tr('Đăng bán xe', 'List a car')}
            </Link>
            {signedIn && (
              <Link aria-current={mine ? 'page' : undefined} to="/market?mine=1">
                {tr('Tin của tôi', 'My posts')}
              </Link>
            )}
          </nav>
        </div>
        {publish || mine ? (
          !signedIn ? (
            <section className="market-record">
              <h2>{tr('Đăng nhập để đăng tin bán xe cũ', 'Sign in to sell your car')}</h2>
              <p>
                {tr(
                  'Đăng tin miễn phí. Phí sàn là 2% giá bán thành công, do người bán trả.',
                  'Free to list. Sellers pay 2% of the final sale price.',
                )}
              </p>
              <Link
                className="tp-btn"
                to="/login"
                state={{ returnTo: mine ? '/market?mine=1' : '/market?post=1' }}
              >
                {tr('Đăng nhập', 'Sign in')}
              </Link>
            </section>
          ) : publish ? (
            <Publish
              onSuccess={() => {
                setSent(true);
                navigate({ mine: '1' });
                window.scrollTo(0, 0);
              }}
            />
          ) : (
            <>
              {sent && (
                <p role="status">{tr('Tin đã gửi và đang chờ duyệt.', 'Submitted for moderation.')}</p>
              )}
              {data?.slice(0, size).map((p) => (
                <MyPost key={p._id} post={p} reload={reload} />
              ))}
            </>
          )
        ) : (
          <>
            <p>
              {tr(
                'Gọi trực tiếp cho người bán mà không cần tài khoản. Hãy xem xe và kiểm tra giấy tờ trước khi giao dịch.',
                'Call the seller without an account. Inspect the vehicle and documents before buying.',
              )}
            </p>
            <form
              className="market-search"
              key={filters.q + '-' + filters.max}
              onSubmit={(e) => {
                e.preventDefault();
                navigate(new URLSearchParams(new FormData(e.currentTarget)));
              }}
            >
              <label>
                {tr('Tên xe hoặc khu vực', 'Model or location')}
                <input name="q" defaultValue={filters.q} maxLength={80} placeholder="Toyota, Hà Nội…" />
              </label>
              <label>
                {tr('Giá tối đa (₫)', 'Max price (VND)')}
                <input
                  type="number"
                  min="1"
                  max="1000000000000"
                  name="max"
                  defaultValue={filters.max}
                  placeholder={tr('Không giới hạn', 'Any price')}
                />
              </label>
              <button className="tp-btn">{tr('Tìm xe', 'Search')}</button>
              <button type="button" onClick={() => navigate({})}>
                {tr('Xóa lọc', 'Reset')}
              </button>
            </form>
            <div className="post-list">
              {data?.slice(0, size).map((p) => (
                <article key={p._id}>
                  {p.photo ? (
                    <img loading="lazy" src={p.photo} alt={p.title} />
                  ) : (
                    <div className="market-placeholder">
                      <Icon name="car" size={54} />
                      {tr('Chưa có ảnh', 'No photo')}
                    </div>
                  )}
                  <small>
                    {[p.location, p.year, p.km != null ? Number(p.km).toLocaleString() + ' km' : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                  <h3>{p.title}</h3>
                  <b>{money(p.price)}</b>
                  <p>{p.body}</p>
                  <small>
                    {tr('Người bán', 'Seller')} · {p.author}
                  </small>
                  <a className="tp-btn" href={'tel:' + p.phone}>
                    <Icon name="phone" size={18} />
                    {tr('Gọi', 'Call')} {p.phone}
                  </a>
                </article>
              ))}
            </div>
          </>
        )}
        {path &&
          (error ? (
            <p role="alert">
              {error} <button onClick={reload}>{tr('Thử lại', 'Retry')}</button>
            </p>
          ) : !data ? (
            <p>{tr('Đang tải…', 'Loading…')}</p>
          ) : !data.length ? (
            <p>{mine ? tr('Chưa có tin.', 'No posts.') : tr('Chưa có tin phù hợp.', 'No matching cars.')}</p>
          ) : null)}
        {path && (page > 1 || data?.length > size) && (
          <nav className="market-pages">
            <button disabled={page === 1} onClick={() => pageTo(page - 1)}>
              ← {tr('Trước', 'Previous')}
            </button>
            {page}
            <button disabled={!data || data.length <= size} onClick={() => pageTo(page + 1)}>
              {tr('Sau', 'Next')} →
            </button>
          </nav>
        )}
      </section>
    </main>
  );
}
