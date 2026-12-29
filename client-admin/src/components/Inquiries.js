import { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import MyContext from '../contexts/MyContext';

const statuses = { new: 'Mới nhận', contacted: 'Đã liên hệ', scheduled: 'Đã hẹn', closed: 'Đã đóng' };
const types = { sell: 'Bán xe', exchange: 'Đổi xe', drive: 'Lái thử', consult: 'Tư vấn' };

export default function Inquiries() {
  const { token } = useContext(MyContext);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [version, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setData(null);
    axios.get('/api/admin/inquiries', { headers: { 'x-access-token': token }, params: { status: filter, page }, signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (page > 1 && !data.items.length) setPage(page - 1);
        else setData(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError('Không tải được yêu cầu.'); });
    return () => controller.abort();
  }, [filter, page, version, token]);
  async function update(id, status) {
    setBusy(true);
    try {
      await axios.patch('/api/admin/inquiries/' + id, { status }, { headers: { 'x-access-token': token } });
      refresh(v => v + 1);
    } catch { setError('Không cập nhật được trạng thái.'); }
    finally { setBusy(false); }
  }
  return <main className="container py-4">
    <div className="d-flex gap-3 flex-wrap align-items-center mb-4">
      <h2 className="me-auto mb-0">Yêu cầu khách hàng {data && '(' + data.total + ')'}</h2>
      <select aria-label="Trạng thái" className="form-select w-auto" value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }}>
        <option value="">Mọi trạng thái</option>
        {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <button className="btn btn-dark" onClick={() => refresh(v => v + 1)}>Tải lại</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p>Đang tải…</p>}
    {data && (!data.total ? <p>Chưa có yêu cầu phù hợp.</p> : <>
      <div className="table-responsive"><table className="table align-middle">
        <thead><tr><th>Yêu cầu</th><th>Liên hệ</th><th>Xe hiện tại</th><th>Xe quan tâm</th><th>Ghi chú</th><th>Xử lý</th></tr></thead>
        <tbody>{data.items.map(row => <tr key={row._id}>
          <td><b>{types[row.type]}</b> · {row.reference.slice(0,8).toUpperCase()}<br/>{new Date(row.createdAt).toLocaleString('vi-VN')}</td>
          <td>{row.name}<br/><a href={'tel:' + row.phone}>{row.phone}</a></td>
          <td>{row.vehicle ? row.vehicle + ' · ' + row.year + ' · ' + row.km.toLocaleString('vi-VN') + ' km' : '—'}</td>
          <td>{row.target?.name || '—'}{row.preferredDate && <p>Ngày mong muốn {row.preferredDate.split('-').reverse().join('/')} {row.slot} {row.branch}</p>}</td>
          <td style={{maxWidth:240,overflowWrap:'anywhere'}}>{row.note}</td>
          <td><select style={{minWidth:145}} className="form-select" aria-label={'Trạng thái ' + row.name} disabled={busy||row.status==='closed'} value={row.status} onChange={e => update(row._id,e.target.value)}>
            {Object.entries(statuses).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
          </select></td>
        </tr>)}</tbody>
      </table></div>
      {data.total > 20 && <div><button disabled={page===1} onClick={()=>setPage(page-1)}>Trước</button> {page} / {Math.ceil(data.total/20)} <button disabled={page*20>=data.total} onClick={()=>setPage(page+1)}>Sau</button></div>}
    </>)}
  </main>;
}
