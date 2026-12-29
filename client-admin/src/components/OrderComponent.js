import { tr } from './Display';
import statusText from '../utils/statusText';
import money from '../utils/money';
import React, { Component } from 'react';
import axios from 'axios';
import MyContext from '../contexts/MyContext';

class Order extends Component {
  static contextType = MyContext;

  constructor(props) {
    super(props);
    this.state = {
      orders: [],
      loading: true,
      error: '',
      selectedOrder: null,
    };
  }

  componentDidMount() {
    this.fetchOrders();
  }

  fetchOrders = async () => {
    const { token } = this.context;
    if (!token) {
      this.setState({ error: 'Please login as admin', loading: false });
      return;
    }
    try {
      this.setState({ loading: true, error: '' });
      const response = await axios.get('/api/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Fetched orders:', response.data); // Debug
      this.setState({
        orders: Array.isArray(response.data) ? response.data : [],
        loading: false,
      });
    } catch (error) {
      console.error('Error fetching orders:', error.response?.data || error.message);
      this.setState({
        orders: [],
        loading: false,
        error: error.response?.data?.error || tr('Không tải được đơn hàng', 'Could not load orders'),
      });
    }
  };

  updateOrderStatus = async (orderId, newStatus) => {
    const { token } = this.context;
    if (!token) {
      this.setState({ error: 'Please login as admin' });
      return;
    }
    try {
      const response = await axios.patch(
        `/api/admin/orders/${orderId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      console.log('Updated order:', response.data); // Debug
      this.setState((prevState) => ({
        orders: prevState.orders.map((order) =>
          order._id === orderId ? { ...order, status: newStatus } : order,
        ),
        error: '',
      }));
    } catch (error) {
      console.error('Error updating status:', error.response?.data || error.message);
      this.setState({
        error: error.response?.data?.error || `Failed to update order ${orderId}`,
      });
    }
  };

  render() {
    const { orders, loading, error } = this.state;
    const statusOptions = ['Pending', 'Approved', 'Shipped', 'Delivered', 'Cancelled'];

    return (
      <div className="order-container container mt-4">
        <h2 className="text-primary mb-4">{tr('Quản lý đơn hàng', 'Order management')}</h2>
        {!loading && !error && (
          <p>
            {tr('Doanh thu đã giao', 'Delivered revenue')}{' '}
            <strong>
              {money(
                orders
                  .filter((order) => order.status === 'Delivered')
                  .reduce((sum, order) => sum + (Number(order.total) || 0), 0),
              )}
            </strong>
          </p>
        )}
        {this.state.selectedOrder && (
          <section className="card p-3 mb-3">
            <h3>{tr('Chi tiết đơn', 'Order details')}</h3>
            <p>
              {tr('Mã đơn', 'Order ID')} {this.state.selectedOrder._id}
            </p>
            <p>
              {this.state.selectedOrder.customer?.name} ·{' '}
              {this.state.selectedOrder.customer?.phone || tr('Chưa có số điện thoại', 'No phone number')} ·{' '}
              {this.state.selectedOrder.customer?.email}
            </p>
            <ul>
              {this.state.selectedOrder.items?.map((item, index) => (
                <li key={index}>
                  {item.product?.name} × {item.quantity}
                  {item.colorPreference && (
                    <small className="d-block">
                      {tr('Màu mong muốn ·', 'Preferred color ·')} {item.colorPreference}
                    </small>
                  )}
                </li>
              ))}
            </ul>
            <button
              className="btn btn-outline-secondary"
              onClick={() => this.setState({ selectedOrder: null })}
            >
              {tr('Đóng', 'Close')}
            </button>
          </section>
        )}
        {error && <div className="alert alert-danger">{error}</div>}
        {loading ? (
          <p>{tr('Đang tải đơn…', 'Loading orders…')}</p>
        ) : orders.length === 0 ? (
          <p>{tr('Chưa có đơn hàng.', 'No orders yet.')}</p>
        ) : (
          <div className="table-responsive">
            <table className="order-table table table-bordered">
              <thead className="table-light">
                <tr>
                  <th>{tr('Mã đơn', 'Order ID')}</th>
                  <th>{tr('Khách hàng', 'Customers')}</th>
                  <th>{tr('Tổng tiền', 'Total')}</th>
                  <th>{tr('Trạng thái', 'Status')}</th>
                  <th>{tr('Thao tác', 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>{order._id}</td>
                    <td>{order.customer?.name || 'Unknown'}</td>
                    <td>{money(order.total)}</td>
                    <td>{statusText(order.status)}</td>
                    <td>
                      <select
                        value={order.status}
                        onChange={(e) => this.updateOrderStatus(order._id, e.target.value)}
                        className="form-select form-select-sm d-inline-block w-auto"
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {statusText(status)}
                          </option>
                        ))}
                      </select>
                      <button
                        className="btn btn-sm btn-primary ms-2"
                        onClick={() => this.setState({ selectedOrder: order })}
                      >
                        {tr('Xem', 'View')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }
}

export default Order;
