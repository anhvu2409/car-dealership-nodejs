import { tr } from './Display';
import { useCallback, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import CategoryDetail from './CategoryDetailComponent';

export default function Category() {
  const { token } = useContext(MyContext);
  const [categories, setCategories] = useState([]);
  const [selected, select] = useState(null);
  const [status, setStatus] = useState('loading');
  const [filter, setFilter] = useState('');
  const refresh = useCallback(
    async (signal) => {
      setStatus('loading');
      try {
        const { data } = await axios.get('/api/admin/categories', {
          signal,
          headers: { Authorization: 'Bearer ' + token },
        });
        if (!signal?.aborted) {
          setCategories(data);
          setStatus('ready');
        }
      } catch {
        if (!signal?.aborted) setStatus('error');
      }
    },
    [token],
  );
  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);
  const visible = categories.filter((category) =>
    category.name?.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <main className="container py-4">
      <h1>{tr('Danh mục xe', 'Vehicle categories')}</h1>
      <div className="row g-4">
        <section className="col-lg-7">
          <label className="w-100">
            {tr('Tìm danh mục', 'Find category')}
            <input
              type="search"
              className="form-control mb-3"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          {status === 'loading' ? (
            <p role="status">{tr('Đang tải…', 'Loading…')}</p>
          ) : status === 'error' ? (
            <p role="alert">
              {tr('Không tải được danh mục.', 'Could not load categories.')}{' '}
              <button onClick={() => refresh()}>{tr('Thử lại', 'Retry')}</button>
            </p>
          ) : visible.length ? (
            <ul className="list-group">
              {visible.map((item) => (
                <li key={item._id} className="list-group-item">
                  <button className="btn btn-link" onClick={() => select(item)}>
                    {item.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p>{tr('Không có danh mục phù hợp.', 'No matching categories.')}</p>
          )}
        </section>
        <section className="col-lg-5">
          <CategoryDetail
            key={selected?._id || 'new'}
            item={selected}
            token={token}
            onNew={() => select(null)}
            onSaved={() => {
              select(null);
              return refresh();
            }}
          />
        </section>
      </div>
    </main>
  );
}
