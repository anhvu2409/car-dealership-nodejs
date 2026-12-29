import { tr as bi } from '../components/Display';
export default function statusText(value) {
  return (
    {
      Pending: bi('Chờ xác nhận', 'Pending'),
      Approved: bi('Đã xác nhận', 'Confirmed'),
      Shipped: bi('Đang giao', 'In transit'),
      Delivered: bi('Đã giao', 'Delivered'),
      Cancelled: bi('Đã hủy', 'Canceled'),
      Rejected: bi('Từ chối', 'Rejected'),
    }[value] || value
  );
}
