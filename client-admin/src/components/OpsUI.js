import { Link } from 'react-router-dom';
import { tr, english } from './Display';
import { useContext, useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import './ops.css';

export const amount = (value) => Number(value || 0).toLocaleString(english ? 'en-US' : 'vi-VN') + ' ₫';
export const when = (value) => new Date(value).toLocaleString(english ? 'en-US' : 'vi-VN');
const failure = (e) =>
  e.response?.data?.message ||
  (e.response?.status === 403
    ? tr('Bạn chưa được cấp quyền cho thao tác này.', 'You do not have permission for this action.')
    : tr('Không thể xử lý yêu cầu. Vui lòng thử lại.', 'Request failed. Please retry.'));
function asPhoto(file, limit) {
  if (file.size > limit) throw new Error(tr('Ảnh quá lớn.', 'Image too large.'));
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
      say(tr('Đã cập nhật.', 'Updated.'));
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
        say(tr('Hãy kiểm tra kích thước ảnh.', 'Check image size.'));
      }
    };
  }
  const data = row.path === path ? row.data : null;
  const status = (
    <div aria-live="polite">
      {busy
        ? tr('Đang lưu…', 'Saving…')
        : row.error || message || (path && !data ? tr('Đang tải…', 'Loading…') : '')}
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
    <p className="text-muted">{tr('Chưa có dữ liệu.', 'No data yet.')}</p>
  );
}
export function Dashboard() {
  const [days, period] = useState(30);
  const { data, status, call, say } = useOps('summary?days=' + days);
  async function download() {
    try {
      const file = await call('report?days=' + days, 'get', null, 'blob');
      const a = document.createElement('a');
      a.download = 'TPV.xlsx';
      a.href = URL.createObjectURL(file);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      say(failure(e));
    }
  }
  const [metric, choose] = useState('revenue');
  const rows = data?.daily || [];
  const ceiling = Math.max(1, ...rows.map((row) => row[metric]));
  const total = data?.brands?.reduce((sum, row) => sum + row.count, 0) || 0;
  const statusLabels = {
    Pending: tr('Chờ duyệt', 'Pending'),
    Approved: tr('Đã duyệt', 'Approved'),
    Shipped: tr('Đang giao', 'In transit'),
    Delivered: tr('Đã giao', 'Delivered'),
    Rejected: tr('Từ chối', 'Rejected'),
    Cancelled: tr('Đã hủy', 'Cancelled'),
  };
  const [index, point] = useState(null);
  const hovered = rows[index ?? rows.length - 1];
  const coords = rows.map((r, i) => [(i * 600) / (days - 1), 150 - (140 * r[metric]) / ceiling]);
  return (
    <section className="insights">
      <div className="dash-heading">
        <div>
          <h1>{tr('Hoạt động đại lý', 'Dealership overview')}</h1>
          <p>
            {rows[0]?.date} — {rows.at(-1)?.date}
          </p>
        </div>
        <div className="dash-buttons">
          <select
            aria-label={tr('Khoảng thời gian', 'Period')}
            value={days}
            onChange={(e) => {
              period(+e.target.value);
              point(null);
            }}
          >
            {[7, 30, 90, 365].map((n) => (
              <option key={n} value={n}>
                {n} {tr('ngày qua', 'days')}
              </option>
            ))}
          </select>
          {data && data.role !== 'sales' && (
            <button onClick={download}>{tr('Xuất Excel', 'Export Excel')}</button>
          )}
          <button onClick={() => window.print()}>{tr('In / PDF', 'Print / PDF')}</button>
        </div>
      </div>
      {status}
      {data && (
        <>
          <div className="kpis">
            {[
              [
                tr('Doanh thu', 'Revenue'),
                amount(data.revenue),
                'order',
                tr('Đã giao và bán trực tiếp', 'Delivered & direct sales'),
              ],
              [
                tr('Đơn hàng', 'Orders'),
                data.orders,
                'order',
                data.pending + tr(' đang chờ duyệt', ' awaiting approval'),
              ],
              [
                tr('Yêu cầu mới', 'New inquiries'),
                data.leads,
                'inquiries',
                data.queue + tr(' chưa liên hệ', ' awaiting contact'),
              ],
              [
                tr('Khách đang hoạt động', 'Active customers'),
                data.customers,
                'customer',
                tr('Tất cả tài khoản đã kích hoạt', 'All activated accounts'),
              ],
            ].map(([name, value, url, caption]) => (
              <Link key={name} to={'/admin/' + url}>
                <span>
                  {name}
                  <i>↗</i>
                </span>
                <strong>{value}</strong>
                <small>{caption}</small>
              </Link>
            ))}
          </div>
          {data.marketFees && (
            <section className="fee-summary">
              <Link to="/admin/ops/posts">{tr('Chợ xe cũ · Phí sàn', 'Used cars · Platform fees')} →</Link>
              <span>
                {tr('Đã thu trong kỳ', 'Received this period')} ({data.marketFees.sold?.count || 0}){' '}
                <b>{amount(data.marketFees.sold?.total)}</b>
              </span>
              <span>
                {tr('Đang chờ đối soát', 'Awaiting verification')} ({data.marketFees.reported?.count || 0}){' '}
                <b>{amount(data.marketFees.reported?.total)}</b>
              </span>
            </section>
          )}
          <div className="dash-grid">
            <section>
              <div className="dash-heading">
                <h2>{tr('Theo thời gian', 'Performance')}</h2>
                <div className="dash-tabs">
                  {['revenue', 'orders'].map((k) => (
                    <button key={k} aria-pressed={metric === k} onClick={() => choose(k)}>
                      {k === 'revenue' ? tr('Doanh thu', 'Revenue') : tr('Đơn hàng', 'Orders')}
                    </button>
                  ))}
                </div>
              </div>
              {hovered && (
                <p aria-live="polite">
                  {hovered.date} · <b>{metric === 'revenue' ? amount(hovered[metric]) : hovered[metric]}</b>
                </p>
              )}
              <svg
                className="dash-plot"
                viewBox="-6 0 612 164"
                onMouseMove={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  point(Math.round(((e.clientX - box.left) / box.width) * (days - 1)));
                }}
                onMouseLeave={() => point(null)}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="sales-area" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#fa652f" stopOpacity=".35" />
                    <stop offset="1" stopColor="#fa652f" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                {[10, 45, 80, 115, 150].map((y) => (
                  <path
                    key={y}
                    d={'M0 ' + y + 'h600'}
                    stroke="currentColor"
                    opacity=".13"
                    strokeDasharray="5 5"
                  />
                ))}
                <polygon points={'0,150 ' + coords.join(' ') + ' 600,150'} fill="url(#sales-area)" />
                <polyline
                  fill="none"
                  stroke="#fe6431"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  points={coords.join(' ')}
                />
                {coords[index ?? days - 1] && (
                  <circle
                    fill="#fb6124"
                    r="5"
                    cx={coords[index ?? days - 1][0]}
                    cy={coords[index ?? days - 1][1]}
                  />
                )}
              </svg>
              <input
                type="range"
                min="0"
                max={days - 1}
                value={index ?? days - 1}
                onChange={(e) => point(+e.target.value)}
                aria-label={tr('Xem từng ngày', 'Inspect date')}
              />
              <div className="dash-heading">
                <small>{rows[0]?.date}</small>
                <small>{rows.at(-1)?.date}</small>
              </div>
              <small>
                {tr(
                  'Đơn đã giao tính theo ngày đặt. Bán trực tiếp tính theo ngày xuất kho.',
                  'Delivered orders use order dates. Direct sales use handover dates.',
                )}
              </small>
            </section>
            <section>
              <h2>{tr('Cơ cấu kho xe', 'Inventory by brand')}</h2>
              <p>
                {total} {tr('mẫu xe', 'models')} · {data.stock} {tr('VIN trống', 'available units')}
              </p>
              {(data.brands || []).map((b) => (
                <div key={b._id || 'none'} className="dash-line">
                  <span>{b._id || '—'}</span>
                  <meter value={b.count} max={total} />
                  <strong>{b.count}</strong>
                </div>
              ))}
            </section>
            <section>
              <div className="dash-heading">
                <h2>{tr('Lịch hẹn sắp tới', 'Upcoming appointments')}</h2>
                <Link to="/admin/ops/calendar">{tr('Mở lịch', 'Calendar')} →</Link>
              </div>
              {data.upcoming?.length ? (
                data.upcoming.map((r) => (
                  <div className="dash-heading dash-book" key={r._id}>
                    <b>{r.type === 'service' && tr('Xưởng · ', 'Workshop · ')}{r.target?.name}</b>
                    <span>
                      {r.preferredDate} · {r.slot || '—'} · {r.branch}
                    </span>
                  </div>
                ))
              ) : (
                <p>{tr('Chưa có lịch hẹn sắp tới.', 'No upcoming appointments.')}</p>
              )}
              <Link to="/admin/inquiries">{tr('Xử lý yêu cầu', 'Manage inquiries')} →</Link>
            </section>
            <section>
              <h2>{tr('Trạng thái đơn hàng', 'Order breakdown')}</h2>
              {Object.entries(data.breakdown || {}).map(([key, count]) => (
                <div key={key} className="dash-line">
                  <span>{statusLabels[key]}</span>
                  <meter value={count} max={data.orders || 1} />
                  <strong>{count}</strong>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
