import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { tr, english } from './Display';
import { useSite } from './Portal';
import { useShowroom, Icon } from './Showroom';
import './home-trust.css';

function Mark({ kind }) {
  const paths = {
    compare: 'M4 5h6v14H4zM14 5h6v14h-6zM7 9h0m10 0h0M6 13h2m8 0h2',
    cost: 'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 7h6m-6 4h6m-6 4h3',
    drive: 'M4 10l2-5h12l2 5M3 10h18v8H3zM5 18v2m14-2v2M6 14h2m8 0h2',
  };
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}
export function WhyTPV() {
  const reasons = [
    [
      'compare',
      tr('Hiểu chiếc xe bạn chọn', 'Know your next car'),
      tr(
        'Đặt thông số cạnh nhau, xem ảnh thật và hỏi thêm về phiên bản trước khi quyết định.',
        'Compare specifications, browse vehicle photos and confirm the trim before deciding.',
      ),
      '/compare',
      tr('So sánh xe', 'Compare cars'),
    ],
    [
      'cost',
      tr('Chủ động với ngân sách', 'Plan your budget'),
      tr(
        'Theo dõi giá niêm yết, xem ưu đãi và ước tính chi phí lăn bánh, trả góp ngay trên trang xe.',
        'Track listed prices, see offers and estimate on-road costs and financing on each vehicle page.',
      ),
      '/inventory',
      tr('Khám phá kho xe', 'Browse inventory'),
    ],
    [
      'drive',
      tr('Trải nghiệm rồi quyết định', 'Take the wheel first'),
      tr(
        'Chọn xe và gửi ngày lái thử thuận tiện. Đội ngũ TPV sẽ liên hệ xác nhận lịch hẹn với bạn.',
        'Choose a car and request a convenient test drive date. Our team will contact you to confirm.',
      ),
      '/drive',
      tr('Hẹn lái thử', 'Book a test drive'),
    ],
  ];
  return (
    <section className="trust-section" aria-labelledby="why-tpv">
      <div className="trust-heading">
        <div>
          <span className="trust-kicker">THE TPV EXPERIENCE</span>
          <h2 id="why-tpv">{tr('Vì sao chọn TPV Auto?', 'Why choose TPV Auto?')}</h2>
        </div>
        <p>
          {tr(
            'Một chiếc xe phù hợp bắt đầu từ những thông tin rõ ràng.',
            'A car that fits you starts with clear information.',
          )}
        </p>
      </div>
      <div className="trust-layout">
        <div className="trust-feature">
          <img src="/auto/drive-2.jpg" alt="" loading="lazy" />
          <span className="trust-feature-tag">
            TPV AUTO <span>•</span> {tr('Cùng bạn chọn xe', 'Find your next car')}
          </span>
          <div className="trust-feature-copy">
            <h3>
              {tr('Bạn chọn hành trình.', 'Your journey.')}
              <br />
              <em>{tr('Chúng tôi cùng bạn chọn xe.', 'Your kind of car.')}</em>
            </h3>
            <p>
              {tr(
                'Từ lần tìm hiểu đầu tiên đến buổi lái thử, luôn có một bước tiếp theo thật rõ ràng.',
                'From your first search to your test drive, there is always a clear next step.',
              )}
            </p>
            <Link to="/buy">
              {tr('Trò chuyện về chiếc xe của bạn', 'Let’s talk about your next car')}{' '}
              <Icon name="arrow" size={19} />
            </Link>
            <small>{tr('Liên hệ mua xe không cần đăng nhập', 'Contact our team without signing in')}</small>
          </div>
        </div>
        <div className="trust-reasons">
          {reasons.map(([icon, title, body, to, cta], i) => (
            <article key={icon}>
              <span className="trust-icon">
                <Mark kind={icon} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
                <Link to={to}>
                  {cta} <Icon name="arrow" size={16} />
                </Link>
              </div>
              <span className="trust-number">0{i + 1}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
function Stars({ rating }) {
  return (
    <span className="review-stars" aria-label={rating + tr(' trên 5 sao', ' out of 5 stars')}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span aria-hidden="true" key={n} className={n > Math.round(rating) ? 'star-muted' : ''}>
          ★
        </span>
      ))}
    </span>
  );
}
function ReviewCard({ review: r, car, copy }) {
  const name = r.author || tr('Khách hàng TPV', 'TPV customer');
  return (
    <article className="customer-quote" aria-hidden={copy || undefined}>
      <div className="quote-top">
        <Stars rating={r.rating} />
        <span className="quote-symbol" aria-hidden="true">
          “
        </span>
      </div>
      <blockquote>{r.body}</blockquote>
      <footer>
        <span className="quote-avatar" aria-hidden="true">
          {name
            .trim()
            .split(/\s+/)
            .slice(-2)
            .map((n) => n[0])
            .join('')
            .toUpperCase()}
        </span>
        <div>
          <b>{name}</b>
          {car ? (
            copy ? (
              <span>{car.name}</span>
            ) : (
              <Link to={'/product/' + car._id}>{car.name} ↗</Link>
            )
          ) : (
            <span>TPV Auto</span>
          )}
        </div>
      </footer>
    </article>
  );
}
export function CustomerReviews() {
  const { reviews = [], reviewStats, siteLoading, siteError, reloadSite } = useSite(),
    { cars = [] } = useShowroom();
  const [paused, setPaused] = useState(false),
    [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return;
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const valid = reviews.filter((r) => Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5 && r.body);
  const loop =
    valid.length > 1 && valid.length < 4
      ? Array.from({ length: Math.ceil(4 / valid.length) }, () => valid).flat()
      : valid;
  const count = reviewStats?.count ?? valid.length;
  const average =
    reviewStats?.average ??
    (valid.length ? valid.reduce((sum, r) => sum + r.rating, 0) / valid.length : null);
  const moving = valid.length > 1 && !reduced;
  return (
    <section className="trust-section reviews-section" aria-labelledby="customer-voices">
      <div className="trust-heading">
        <div>
          <span className="trust-kicker">{tr('GÓC NHÌN TỪ NGƯỜI CẦM LÁI', 'FROM THE DRIVER’S SEAT')}</span>
          <h2 id="customer-voices">{tr('Trải nghiệm được kể lại.', 'Stories from behind the wheel.')}</h2>
        </div>
        <div className="review-actions">
          {moving && (
            <button
              className="review-pause"
              type="button"
              aria-pressed={paused}
              onClick={() => setPaused((v) => !v)}
            >
              <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
              {paused ? tr('Tiếp tục', 'Play') : tr('Dừng để đọc', 'Pause to read')}
            </button>
          )}
          <Link to="/inventory">
            {tr('Chia sẻ trải nghiệm', 'Share your experience')} <Icon name="arrow" size={17} />
          </Link>
        </div>
      </div>
      <div className="reviews-layout">
        <aside className="review-score">
          <span className="score-caption">{tr('ĐÁNH GIÁ TẠI TPV AUTO', 'TPV AUTO REVIEWS')}</span>
          <div className="score-value">
            {count && average != null
              ? average.toLocaleString(english ? 'en-US' : 'vi-VN', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })
              : '—'}
            <span>/ 5</span>
          </div>
          {count > 0 && average != null && <Stars rating={average} />}
          <p>
            {count
              ? count + tr(' đánh giá đã được duyệt', ' approved reviews')
              : tr('Hành trình đầu tiên bắt đầu từ bạn.', 'The first story starts with you.')}
          </p>
          <span className="score-divider" />
          <small>{tr('Chia sẻ của người dùng trên TPV Auto.', 'Shared by users on TPV Auto.')}</small>
        </aside>
        {siteError ? (
          <div className="review-invitation" role="status">
            <div>
              <h3>{tr('Chưa tải được đánh giá', 'Reviews could not be loaded')}</h3>
              <button type="button" className="tp-btn" onClick={reloadSite}>
                {tr('Thử lại', 'Retry')}
              </button>
            </div>
          </div>
        ) : siteLoading ? (
          <div className="review-invitation" role="status">
            {tr('Đang tải trải nghiệm khách hàng…', 'Loading customer experiences…')}
          </div>
        ) : valid.length ? (
          <div
            className={'review-window' + (moving ? ' is-moving' : '')}
            tabIndex="0"
            role="region"
            aria-label={tr(
              'Đánh giá khách hàng. Di chuột hoặc chọn dừng để đọc.',
              'Customer reviews. Hover or press pause to read.',
            )}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setPaused(true);
            }}
          >
            <div
              className="review-track"
              style={{
                '--review-duration': Math.max(32, valid.length * 9) + 's',
                animationPlayState: paused ? 'paused' : 'running',
              }}
            >
              <div className="review-group">
                {(moving ? loop : valid).map((r, i) => (
                  <ReviewCard
                    key={r._id + '-' + i}
                    copy={i >= valid.length}
                    review={r}
                    car={cars.find((c) => c._id === r.product)}
                  />
                ))}
              </div>
              {moving && (
                <div className="review-group review-copy" aria-hidden="true">
                  {loop.map((r, i) => (
                    <ReviewCard
                      key={r._id + '-' + i}
                      review={r}
                      car={cars.find((c) => c._id === r.product)}
                      copy
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="review-invitation">
            <span className="invitation-mark" aria-hidden="true">
              “
            </span>
            <div>
              <h3>{tr('Chiếc xe của bạn, câu chuyện của bạn.', 'Your car. Your story.')}</h3>
              <p>
                {tr(
                  'Bạn đã trải nghiệm một mẫu xe tại TPV? Chọn chiếc xe đó và để lại cảm nhận. Đánh giá sẽ xuất hiện tại đây sau khi được duyệt.',
                  'Tried a car at TPV? Open its page and tell us about your experience. Your review will appear here after approval.',
                )}
              </p>
              <Link className="tp-btn" to="/inventory">
                {tr('Chọn xe để viết đánh giá', 'Choose a car to review')} <Icon name="arrow" size={17} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
