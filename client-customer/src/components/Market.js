import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShowroom } from './Showroom';
import { useApi, useData, errorText, readFile } from './Portal';
import money from '../utils/money';

function Posts({ product }) {
  const { signedIn } = useShowroom();
  const api = useApi(),
    posts = useData('posts' + (product ? '?product=' + product : ''));
  const mine = useData(signedIn && !product ? 'my-posts' : null);
  const [message, say] = useState(''),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    wait(true);
    try {
      const values = Object.fromEntries(new FormData(form));
      values.photo = await readFile(values.photo);
      await api('posts', 'post', { ...values, kind: product ? 'review' : 'listing', product });
      form.reset();
      mine.reload();
      say('Đã gửi. Bài của bạn sẽ hiển thị sau khi được duyệt.');
    } catch (e) {
      say(errorText(e));
    } finally {
      wait(false);
    }
  }
  async function remove(id) {
    if (!window.confirm('Gỡ bài này khỏi trang?')) return;
    try {
      await api('posts/' + id, 'delete');
      mine.reload();
      posts.reload();
      say('Đã gỡ bài.');
    } catch (e) {
      say(errorText(e));
    }
  }
  return (
    <section className="hub inset">
      {product ? (
        <h2>Đánh giá xe</h2>
      ) : (
        <>
          <h1>Chợ xe cộng đồng</h1>
          <p>Tin do người dùng đăng. Hãy kiểm tra giấy tờ và xem xe trực tiếp trước khi giao dịch.</p>
        </>
      )}
      {signedIn ? (
        <details>
          <summary>{product ? 'Viết đánh giá' : 'Đăng tin bán xe'}</summary>
          <form onSubmit={submit}>
            {product ? (
              <label>
                Điểm đánh giá
                <select name="rating">
                  {[5, 4, 3, 2, 1].map((i) => (
                    <option key={i} value={i}>
                      {i} sao
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label>
                  Tên xe và đời xe
                  <input name="title" maxLength="120" required />
                </label>
                <label>
                  Giá bán (đồng)
                  <input type="number" min="1" name="price" required />
                </label>
                <label>
                  Số điện thoại công khai
                  <input name="phone" type="tel" required />
                </label>
              </>
            )}
            <label>
              {product ? 'Chia sẻ trải nghiệm lái' : 'Thông tin xe'}
              <textarea name="body" required maxLength="1500" />
            </label>
            <label>
              Ảnh minh họa · tối đa 500 KB
              <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
            </label>
            <button className="tp-btn" disabled={busy}>
              Gửi duyệt
            </button>
          </form>
        </details>
      ) : (
        <Link to="/login">Đăng nhập để {product ? 'đánh giá' : 'đăng tin'}</Link>
      )}
      <p role="status">{message || posts.error || mine.error}</p>
      {mine.data?.length > 0 && (
        <details>
          <summary>Bài của tôi ({mine.data.length})</summary>
          {mine.data.map((p) => (
            <div className="notice" key={p._id}>
              {p.title || p.body.slice(0, 50)} ·{' '}
              {{ pending: 'Chờ duyệt', approved: 'Đã đăng', rejected: 'Từ chối' }[p.status]}{' '}
              <button onClick={() => remove(p._id)}>Gỡ bài</button>
            </div>
          ))}
        </details>
      )}
      <div className="post-list">
        {posts.data?.map((p) => (
          <article key={p._id}>
            {p.photo && <img loading="lazy" src={p.photo} alt={p.title || 'Ảnh đánh giá'} />}
            {product ? (
              <b>
                {'★'.repeat(p.rating)} · {p.author}
              </b>
            ) : (
              <>
                <h3>{p.title}</h3>
                <b>{money(p.price)}</b>
              </>
            )}
            <p>{p.body}</p>
            {p.phone && <a href={'tel:' + p.phone}>Gọi {p.phone}</a>}
          </article>
        ))}
      </div>
      {posts.data?.length === 0 && <p>{product ? 'Chưa có đánh giá.' : 'Chưa có tin đang bán.'}</p>}
    </section>
  );
}
export default function Market() {
  return (
    <main className="tp-wrap tp-page">
      <Posts />
    </main>
  );
}
export { Posts };
