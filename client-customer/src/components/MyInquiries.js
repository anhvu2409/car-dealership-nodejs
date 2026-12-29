import {useContext, useEffect, useState} from 'react';
import axios from 'axios';
import {Link} from 'react-router-dom';
import MyContext from '../contexts/MyContext';

const typeNames = {drive:'Lái thử', exchange:'Trao đổi xe', sell:'Bán xe', consult:'Tư vấn'};
const statusNames = {new:'Đã tiếp nhận', contacted:'Đã liên hệ', scheduled:'Đã hẹn', closed:'Đã đóng'};
export default function MyInquiries() {
  const {token} = useContext(MyContext);
  const [items,setItems]=useState(null);
  const [version,reload]=useState(0);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    setError(false);
    setItems(null);
    axios.get('/api/customer/inquiries',{signal:controller.signal,headers:{Authorization:'Bearer '+token}})
      .then(({data})=>{if(!controller.signal.aborted)setItems(data);})
      .catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[token,version]);
  return <main className="tp-page tp-wrap">
    <div className="tp-heading"><h1>Yêu cầu của tôi</h1>
      <button className="btn btn-outline-secondary" onClick={()=>reload(n=>n+1)}>Tải lại</button>
    </div>
    <p>Lịch sử 100 yêu cầu gần nhất gửi khi đăng nhập. Ngày lái thử cần được đại lý xác nhận.</p>
    {error ? <p role="alert">Không tải được yêu cầu. Vui lòng thử lại.</p> :
      !items ? <p role="status">Đang tải…</p> : !items.length ? <p>Chưa có yêu cầu nào. <Link className="text-primary" to="/drive">Đăng ký lái thử</Link></p> :
      <div className="table-responsive"><table className="table align-middle">
        <thead><tr><th>Mã</th><th>Ngày gửi</th><th>Dịch vụ</th><th>Xe</th><th>Ngày mong muốn</th><th>Trạng thái</th></tr></thead>
        <tbody>{items.map(row=><tr key={row.reference}>
          <td>{row.reference.slice(0,8).toUpperCase()}</td>
          <td>{new Date(row.createdAt).toLocaleDateString('vi-VN')}</td>
          <td>{typeNames[row.type]}</td>
          <td>{[row.vehicle,row.target?.name].filter(Boolean).join(' → ') || '—'}</td>
          <td>{row.preferredDate?.split('-').reverse().join('/') || '—'} {row.slot} {row.branch}</td>
          <td>{statusNames[row.status]}</td>
        </tr>)}</tbody>
      </table></div>}
  </main>;
}
