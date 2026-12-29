import { Link } from 'react-router-dom';
import { useSite } from './Portal';
import { bodyName, useShowroom } from './Showroom';
import VehicleGrid from './VehicleGrid';

export function Discovery() {
  const { cars, saved } = useShowroom();
  const { activity } = useSite();
  const picks = [...saved, ...(activity.data?.recent || []).slice(0, 5)];
  const liked = cars.filter((c) => picks.includes(c._id));
  const score = (car) =>
    liked.reduce(
      (sum, item) =>
        sum +
        (item.brand === car.brand ? 2 : 0) +
        (item.category?._id === car.category?._id ? 3 : 0) +
        (Math.abs(item.price - car.price) < item.price * 0.2 ? 1 : 0),
      0,
    );
  const suggested = liked.length
    ? cars
        .filter((c) => !picks.includes(c._id) && score(c) > 0)
        .sort((a, b) => score(b) - score(a))
        .slice(0, 4)
    : [];
  const categories = [...new Set(cars.map((c) => c.category?.name).filter(Boolean))];
  return (
    <section className="tp-section">
      <div className="tp-heading">
        <h2>Tìm xe theo nhu cầu</h2>
        <Link to="/market">Chợ xe cộng đồng →</Link>
      </div>
      <div className="chips">
        {[500, 700, 1000, 1500].map((n) => (
          <Link key={n} to={'/inventory?max=' + n * 1000000}>
            Đến {n.toLocaleString('vi-VN')} triệu
          </Link>
        ))}
      </div>
      <div className="chips">
        {categories.map((c) => (
          <Link key={c} to={'/inventory?body=' + encodeURIComponent(c)}>
            {bodyName(c)}
          </Link>
        ))}
      </div>
      {!!suggested.length && (
        <>
          <h2>Gợi ý từ xe đã lưu và đã xem</h2>
          <VehicleGrid vehicles={suggested} />
        </>
      )}
    </section>
  );
}
export function News() {
  const { content, reviews } = useSite();
  const { cars } = useShowroom();
  const articles = content.filter((c) => c.kind === 'news');
  const brands = content.filter((c) => c.kind === 'brand' && (c.country || c.models));
  return (
    <>
      {!!brands.length && (
        <section className="tp-section">
          <h2>Hãng xe</h2>
          <div className="post-list">
            {brands.map((b) => (
              <article key={b._id}>
                <Link to={'/inventory?brand=' + encodeURIComponent(b.title)}>{b.title}</Link>
                <p>
                  {b.country} · {b.models}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
      {!!reviews?.length && (
        <section className="tp-section">
          <h2>Góc trải nghiệm</h2>
          <div className="post-list">
            {reviews.map((r) => (
              <article key={r._id}>
                <b>
                  {'★'.repeat(r.rating)} · {r.author}
                </b>
                <p>{r.body}</p>
                <Link to={'/product/' + r.product}>{cars.find((c) => c._id === r.product)?.name}</Link>
              </article>
            ))}
          </div>
        </section>
      )}
      {!!articles.length && (
        <section className="tp-section">
          <h2>Tin từ đại lý</h2>
          <div className="post-list">
            {articles.map((c) => (
              <article key={c._id}>
                {c.image && <img src={c.image} alt="" />}
                <h3>{c.title}</h3>
                <p>{c.body}</p>
                {c.link && <a href={c.link}>Đọc thêm →</a>}
              </article>
            ))}
          </div>
        </section>
      )}{' '}
    </>
  );
}
