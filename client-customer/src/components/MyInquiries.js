import { tr } from './Display';
import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import MyContext from '../contexts/MyContext';

const typeNames = {
  part: tr('Đặt mua phụ tùng', 'Parts request'),
  service: tr('Hẹn xưởng', 'Workshop appointment'),
  drive: tr('Lái thử', 'Test drive'),
  exchange: tr('Trao đổi xe', 'Trade-in'),
  sell: tr('Bán xe', 'Sell'),
  buy: tr('Liên hệ mua xe', 'Purchase inquiry'),
  consult: tr('Tư vấn', 'Advice'),
};
const statusNames = {
  new: tr('Đã tiếp nhận', 'Received'),
  contacted: tr('Đã liên hệ', 'Contacted'),
  scheduled: tr('Đã hẹn', 'Scheduled'),
  closed: tr('Đã đóng', 'Closed'),
};
export default function MyInquiries() {
  const { token } = useContext(MyContext);
  const [items, setItems] = useState(null);
  const [version, reload] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    setItems(null);
    axios
      .get('/api/customer/inquiries', {
        signal: controller.signal,
        headers: { Authorization: 'Bearer ' + token },
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [token, version]);
  return (
    <main className="tp-page tp-wrap">
      <div className="tp-heading">
        <h1>{tr('Yêu cầu của tôi', 'My requests')}</h1>
        <button className="btn btn-outline-secondary" onClick={() => reload((n) => n + 1)}>
          {tr('Tải lại', 'Refresh')}
        </button>
      </div>
      <p>
        {tr(
          'Lịch sử 100 yêu cầu gần nhất gửi khi đăng nhập. Lịch hẹn cần được đại lý xác nhận.',
          'Last 100 requests sent while signed in. Appointments require dealer confirmation.',
        )}
      </p>
      {error ? (
        <p role="alert">
          {tr('Không tải được yêu cầu. Vui lòng thử lại.', 'Could not load requests. Please retry.')}
        </p>
      ) : !items ? (
        <p role="status">{tr('Đang tải…', 'Loading…')}</p>
      ) : !items.length ? (
        <p>
          {tr('Chưa có yêu cầu nào.', 'No requests yet.')}{' '}
          <Link className="text-primary" to="/drive">
            {tr('Đăng ký lái thử', 'Book a test drive')}
          </Link>
        </p>
      ) : (
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>{tr('Mã', 'ID')}</th>
                <th>{tr('Ngày gửi', 'Submitted')}</th>
                <th>{tr('Dịch vụ', 'Service')}</th>
                <th>{tr('Chi tiết', 'Details')}</th>
                <th>{tr('Ngày mong muốn', 'Preferred date')}</th>
                <th>{tr('Trạng thái', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.reference}>
                  <td>{row.reference.slice(0, 8).toUpperCase()}</td>
                  <td>{new Date(row.createdAt).toLocaleDateString('vi-VN')}</td>
                  <td>{typeNames[row.type]}</td>
                  <td>{[row.vehicle, row.target?.name].filter(Boolean).join(' → ') || '—'}{row.quantity && ' × ' + row.quantity}
                    {['part', 'service'].includes(row.type) && row.target?.price && (
                      <strong className="d-block">{(row.target.price * (row.quantity || 1)).toLocaleString('vi-VN')} ₫</strong>
                    )}
                  </td>
                  <td>
                    {row.preferredDate?.split('-').reverse().join('/') || '—'} {row.slot} {row.branch}
                  </td>
                  <td>{statusNames[row.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
