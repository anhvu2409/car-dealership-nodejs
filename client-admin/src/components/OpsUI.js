import { useContext, useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import './ops.css';

export const amount = (value) => Number(value || 0).toLocaleString('vi-VN') + ' ₫';
export const when = (value) => new Date(value).toLocaleString('vi-VN');
const failure = (e) =>
  e.response?.data?.message ||
  (e.response?.status === 403
    ? 'Bạn chưa được cấp quyền cho thao tác này.'
    : 'Không thể xử lý yêu cầu. Vui lòng thử lại.');
function asPhoto(file, limit) {
  if (file.size > limit) throw new Error('Ảnh quá lớn.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export function useOps(path, interval = 0) {
  const { token } = useContext(MyContext);
  const [row, set] = useState({}),
    [busy, wait] = useState(false),
    [message, say] = useState('');
  const [v, update] = useState(0);
  const reload = useCallback(() => update((n) => n + 1), []);
  const call = useCallback(
    async (url, method = 'get', data, responseType) => {
      const result = await axios({
        url: url.startsWith('/') ? url : '/api/admin/' + url,
        method,
        data,
        responseType,
        headers: { 'x-access-token': token },
      });
      return result.data;
    },
    [token],
  );
  useEffect(() => {
    if (!path) return;
    let alive = true;
    async function load() {
      try {
        const data = await call(path);
        if (alive) set({ path, data });
      } catch (e) {
        if (alive) set({ path, error: failure(e) });
      }
    }
    load();
    const timer =
      interval &&
      setInterval(() => {
        if (!document.hidden) load();
      }, interval);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [path, v, call, interval]);
  async function send(url, data, method = 'patch') {
    if (busy) return false;
    wait(true);
    say('');
    try {
      await call(url, method, data);
      reload();
      say('Đã cập nhật.');
      return true;
    } catch (e) {
      say(failure(e));
      return false;
    } finally {
      wait(false);
    }
  }
  function submit(url, method = 'post', extra = {}, then) {
    return async (e) => {
      e.preventDefault();
      const form = e.currentTarget,
        values = Object.fromEntries(new FormData(form));
      try {
        if (values.image instanceof File) {
          if (values.image.size)
            values.image = await asPhoto(values.image, url.startsWith('gallery') ? 6000000 : 512000);
          else delete values.image;
        }
        if (await send(url, { ...values, ...extra }, method)) {
          if (method === 'post') form.reset();
          then?.();
        }
      } catch {
        say('Hãy kiểm tra kích thước ảnh.');
      }
    };
  }
  const data = row.path === path ? row.data : null;
  const status = (
    <div aria-live="polite">
      {busy ? 'Đang lưu…' : row.error || message || (path && !data ? 'Đang tải…' : '')}
    </div>
  );
  return { data, call, send, submit, status, busy, reload, say };
}
export function Field({ name, label, type = 'text', value, options, optional = false, ...rest }) {
  const props = { name, defaultValue: value ?? '', required: !optional, ...rest };
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
          {Object.entries(options).map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea rows="4" {...props} />
      ) : (
        <input type={type} {...props} />
      )}
    </label>
  );
}
export function Rows({ list, children }) {
  if (!list) return null;
  return list.length ? (
    list.map((row, i) => <article key={row._id || i}>{children(row)}</article>)
  ) : (
    <p className="text-muted">Chưa có dữ liệu.</p>
  );
}
export function Dashboard() {
  const [days, period] = useState(30);
  const { data, status, call, say } = useOps('summary?days=' + days);
  const max = Math.max(1, ...(data?.daily.map((d) => d.orders) || []));
  async function download() {
    try {
      const file = await call('report', 'get', null, 'blob');
      const a = document.createElement('a');
      a.download = 'TPV.xlsx';
      a.href = URL.createObjectURL(file);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      say(failure(e));
    }
  }
  return (
    <section className="ops dashboard">
      {status}
      <div className="toolbar">
        <select aria-label="Khoảng thời gian" value={days} onChange={(e) => period(e.target.value)}>
          {[7, 30, 90, 365].map((n) => (
            <option key={n} value={n}>
              {n} ngày qua
            </option>
          ))}
        </select>
        {data && data.role !== 'sales' && <button onClick={download}>Excel · Tất cả đơn</button>}
        <button onClick={() => window.print()}>In / PDF</button>
      </div>
      {data && (
        <>
          <div className="stats">
            {[
              ['Doanh thu bàn giao', amount(data.revenue)],
              ['Đơn đặt', data.orders],
              ['Yêu cầu mới', data.leads],
              ['Tài khoản đang hoạt động', data.customers],
            ].map(([label, value]) => (
              <article key={label}>
                {label}
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          <div className="bars">
            {data.daily.map((day) => (
              <span
                key={day.date}
                title={day.date + ' · ' + day.orders + ' đơn · ' + amount(day.revenue)}
                style={{ height: Math.max(2, (day.orders * 100) / max) + '%' }}
              />
            ))}
          </div>
          <small>
            Số đơn theo ngày · {data.daily[0].date} đến {data.daily.at(-1).date} · Đơn đã giao tính theo ngày
            đặt, bán trực tiếp tính theo ngày xuất
          </small>
        </>
      )}
    </section>
  );
}
