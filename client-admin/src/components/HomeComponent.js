import {Dashboard} from './OpsUI';
import { Link } from 'react-router-dom';

const sections = [
  ['Vận hành','Lịch lái thử, hồ sơ xe, CRM, nội dung và nhân viên','ops/calendar'],
  ['Yêu cầu', 'Liên hệ khách bán xe, đổi xe, lái thử và tư vấn', 'inquiries'],
  ['Kho xe', 'Quản lý giá và thông số xe', 'product'],
  ['Danh mục', 'Phân loại xe theo kiểu dáng', 'category'],
  ['Đơn hàng', 'Kiểm tra và cập nhật trạng thái đơn', 'order'],
  ['Khách hàng', 'Xem tài khoản và lịch sử mua hàng', 'customer']
];

export default function Home() {
  return <main className="container admin-overview"><h1>Quản lý TPV Auto</h1><Dashboard/>
    <div className="admin-shortcuts">{sections.map(([title, description, route]) =>
      <Link key={route} to={'/admin/' + route}><h2>{title} <span aria-hidden="true">↗</span></h2><p>{description}</p></Link>
    )}</div>
  </main>;
}
