import { tr } from './Display';
import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import MyContext from '../contexts/MyContext';

const statuses = {
  new: tr('Mới nhận', 'New'),
  contacted: tr('Đã liên hệ', 'Contacted'),
  scheduled: tr('Đã hẹn', 'Scheduled'),
  closed: tr('Đã đóng', 'Closed'),
};
const types = {
  part: tr('Đặt mua phụ tùng', 'Parts request'),
  service: tr('Hẹn xưởng', 'Workshop appointment'),
  sell: tr('Bán xe', 'Sell'),
  exchange: tr('Đổi xe', 'Trade in'),
  drive: tr('Lái thử', 'Test drive'),
  buy: tr('Liên hệ mua xe', 'Purchase inquiry'),
  consult: tr('Tư vấn', 'Advice'),
};

export default function Inquiries() {
  const { token } = useContext(MyContext);
  const [filter, setFilter] = useState('');
  const [type, chooseType] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [version, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setData(null);
    axios
      .get('/api/admin/inquiries', {
        headers: { 'x-access-token': token },
        params: { status: filter, type, page },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (page > 1 && !data.items.length) setPage(page - 1);
        else setData(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(tr('Không tải được yêu cầu.', 'Could not load requests.'));
      });
    return () => controller.abort();
  }, [filter, type, page, version, token]);
  async function update(id, status) {
    setBusy(true);
    try {
      await axios.patch('/api/admin/inquiries/' + id, { status }, { headers: { 'x-access-token': token } });
      refresh((v) => v + 1);
    } catch {
      setError(tr('Không cập nhật được trạng thái.', 'Could not update status.'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="container py-4">
      <div className="d-flex gap-3 flex-wrap align-items-center mb-4">
        <h2 className="me-auto mb-0">
          {tr('Yêu cầu khách hàng', 'Customer requests')} {data && '(' + data.total + ')'}
        </h2>
        <select className="form-select w-auto" aria-label={tr('Loại yêu cầu', 'Request type')}
          value={type} onChange={(e) => { chooseType(e.target.value); setPage(1); }}>
          <option value="">{tr('Mọi yêu cầu', 'All requests')}</option>
          {Object.entries(types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select
          aria-label={tr('Trạng thái', 'Status')}
          className="form-select w-auto"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{tr('Mọi trạng thái', 'All statuses')}</option>
          {Object.entries(statuses).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <button className="btn btn-dark" onClick={() => refresh((v) => v + 1)}>
          {tr('Tải lại', 'Refresh')}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>{tr('Đang tải…', 'Loading…')}</p>}
      {data &&
        (!data.total ? (
          <p>{tr('Chưa có yêu cầu phù hợp.', 'No matching requests.')}</p>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>{tr('Yêu cầu', 'Request')}</th>
                    <th>{tr('Liên hệ', 'Contact')}</th>
                    <th>{tr('Xe hiện tại', 'Current car')}</th>
                    <th>{tr('Nội dung yêu cầu', 'Request details')}</th>
                    <th>{tr('Ghi chú', 'Notes')}</th>
                    <th>{tr('Xử lý', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => (
                    <tr key={row._id}>
                      <td>
                        <b>{types[row.type]}</b> · {row.reference.slice(0, 8).toUpperCase()}
                        <br />
                        {new Date(row.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td>
                        {row.name}
                        <br />
                        <a href={'tel:' + row.phone}>{row.phone}</a>
                      </td>
                      <td>
                        {[row.vehicle, row.year, row.km != null && row.km.toLocaleString('vi-VN') + ' km']
                          .filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td>
                        {row.target?.name || '—'}{row.quantity && ' × ' + row.quantity}
                        {row.target?.sku && <small className="d-block">{row.target.sku}</small>}
                        {row.type === 'part' && row.target?.price && row.quantity && (
                          <strong className="d-block">{tr('Tạm tính', 'Subtotal')} · {(row.target.price * row.quantity).toLocaleString('vi-VN')} ₫</strong>
                        )}
                        {row.target?.price && (
                          <small className="d-block">{row.target.price.toLocaleString()} ₫</small>
                        )}
                        {row.preferredDate && (
                          <p>
                            {tr('Ngày mong muốn', 'Preferred date')}{' '}
                            {row.preferredDate.split('-').reverse().join('/')} {row.slot} {row.branch}
                          </p>
                        )}
                      </td>
                      <td style={{ maxWidth: 240, overflowWrap: 'anywhere' }}>{row.note}</td>
                      <td>
                        <select
                          style={{ minWidth: 145 }}
                          className="form-select"
                          aria-label={tr('Trạng thái ', 'Status ') + row.name}
                          disabled={busy || row.status === 'closed'}
                          value={row.status}
                          onChange={(e) => update(row._id, e.target.value)}
                        >
                          {Object.entries(statuses).map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.total > 20 && (
              <div>
                <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                  {tr('Trước', 'Previous')}
                </button>{' '}
                {page} / {Math.ceil(data.total / 20)}{' '}
                <button disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)}>
                  {tr('Sau', 'Next')}
                </button>
              </div>
            )}
          </>
        ))}
    </main>
  );
}
