export default function statusText(value) {
  return ({ Pending: 'Chờ xác nhận', Approved: 'Đã xác nhận', Shipped: 'Đang giao', Delivered: 'Đã giao', Cancelled: 'Đã hủy', Rejected: 'Từ chối' })[value] || value;
}
