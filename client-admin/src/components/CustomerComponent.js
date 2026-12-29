import { tr } from './Display';
import statusText from '../utils/statusText';
import money from '../utils/money';
import axios from 'axios';
import React, { Component } from 'react';
import MyContext from '../contexts/MyContext';

class Customer extends Component {
  static contextType = MyContext;

  constructor(props) {
    super(props);
    this.state = {
      customers: [],
      orders: [],
      order: null,
    };
  }

  render() {
    const customers = this.state.customers.map((item) => (
      <tr key={item._id} onClick={() => this.trCustomerClick(item)}>
        <td>{item._id}</td>
        <td>{item.username}</td>
        <td>{item.name}</td>
        <td>{item.email}</td>
        <td>{item.active ? tr('Đang hoạt động', 'Active') : tr('Chưa kích hoạt', 'Not activated')}</td>
        <td>
          {item.active === 0 ? (
            <button className="btn btn-link text-primary action-btn" onClick={() => this.lnkEmailClick(item)}>
              Email
            </button>
          ) : (
            <button
              className="btn btn-link text-danger action-btn"
              onClick={() => this.lnkDeactiveClick(item)}
            >
              {tr('Tạm khóa', 'Suspended')}
            </button>
          )}
        </td>
      </tr>
    ));

    const orders = this.state.orders.map((item) => (
      <tr key={item._id} onClick={() => this.trOrderClick(item)}>
        <td>{item._id}</td>
        <td>{new Date(item.cdate).toLocaleString()}</td>
        <td>{item.customer.name}</td>
        <td>{money(item.total)}</td>
        <td>{statusText(item.status)}</td>
      </tr>
    ));

    return (
      <div className="customer-management">
        <h2 className="text-primary mb-4">{tr('Danh sách khách hàng', 'Customer list')}</h2>
        <div className="table-responsive">
          <table className="table table-hover customer-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">{tr('Tên đăng nhập', 'Username')}</th>
                <th scope="col">{tr('Tên', 'Name')}</th>
                <th scope="col">Email</th>
                <th scope="col">{tr('Trạng thái', 'Status')}</th>
                <th scope="col">{tr('Thao tác', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>{customers}</tbody>
          </table>
        </div>

        {this.state.orders.length > 0 && (
          <div className="mt-4">
            <h2>{tr('Đơn đặt xe', 'Orders')}</h2>
            <div className="table-responsive">
              <table className="table table-hover order-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">{tr('Ngày tạo', 'Created')}</th>
                    <th scope="col">{tr('Tên khách hàng', 'Customer name')}</th>
                    <th scope="col">{tr('Tổng cộng', 'Total')}</th>
                    <th scope="col">{tr('Trạng thái', 'Status')}</th>
                  </tr>
                </thead>
                <tbody>{orders}</tbody>
              </table>
            </div>
          </div>
        )}

        {this.state.order && (
          <div className="mt-4">
            <h2>{tr('Chi tiết đơn', 'Order details')}</h2>
            <div className="table-responsive">
              <table className="table order-detail-table">
                <thead>
                  <tr>
                    <th scope="col">{tr('STT', 'No.')}</th>
                    <th scope="col">{tr('Mã xe', 'Vehicle ID')}</th>
                    <th scope="col">{tr('Tên xe', 'Model')}</th>
                    <th scope="col">{tr('Ảnh', 'Image')}</th>
                    <th scope="col">{tr('Giá', 'Price')}</th>
                    <th scope="col">{tr('Số lượng', 'Quantity')}</th>
                    <th scope="col">{tr('Thành tiền', 'Subtotal')}</th>
                  </tr>
                </thead>
                <tbody>
                  {this.state.order.items.map((item, index) => (
                    <tr key={item.product._id}>
                      <td>{index + 1}</td>
                      <td>{item.product._id}</td>
                      <td>{item.product.name}</td>
                      <td>
                        <img
                          src={'/api/customer/products/' + item.product._id + '/photo'}
                          width="50"
                          height="50"
                          alt={item.product.name}
                        />
                      </td>
                      <td>{money(item.product.price)}</td>
                      <td>{item.quantity}</td>
                      <td>{money(item.product.price * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  componentDidMount() {
    this.apiGetCustomers();
  }

  trCustomerClick(item) {
    this.setState({ orders: [], order: null });
    this.selectedCustomer = item._id;
    this.apiGetOrdersByCustID(item._id);
  }

  trOrderClick(item) {
    this.setState({ order: item });
  }

  lnkDeactiveClick(item) {
    this.apiPutCustomerDeactive(item._id);
  }

  lnkEmailClick(item) {
    this.apiGetCustomerSendmail(item._id);
  }

  apiGetCustomers() {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .get('/api/admin/customers', config)
      .then((res) => {
        this.setState({ customers: res.data });
      })
      .catch((error) => {
        console.error('Error fetching customers:', error);
        alert(tr('Không tải được khách hàng.', 'Could not load customers.'));
      });
  }

  apiGetOrdersByCustID(cid) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .get('/api/admin/orders/customer/' + cid, config)
      .then((res) => {
        if (cid === this.selectedCustomer) this.setState({ orders: res.data });
      })
      .catch((error) => {
        console.error('Error fetching orders:', error);
        if (cid === this.selectedCustomer) this.setState({ orders: [] });
      });
  }

  apiPutCustomerDeactive(id) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .put('/api/admin/customers/deactive/' + id, {}, config)
      .then((res) => {
        if (res.data) {
          this.apiGetCustomers();
        } else {
          alert('Error! An error occurred. Please try again later.');
        }
      })
      .catch((error) => {
        console.error('Error deactivating customer:', error);
        alert(tr('Không thể tạm khóa tài khoản.', 'Could not suspend account.'));
      });
  }

  apiGetCustomerSendmail(id) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .get('/api/admin/customers/sendmail/' + id, config)
      .then((res) => {
        if (res.data?.success) {
          alert(tr('Đã gửi email kích hoạt.', 'Activation email sent.'));
        } else {
          alert(tr('Không gửi được email kích hoạt.', 'Could not send activation email.'));
        }
      })
      .catch((error) => {
        console.error('Error sending verification email:', error);
        alert(
          tr('Chưa gửi được email kích hoạt. Hãy thử lại.', 'Could not send activation email. Please retry.'),
        );
      });
  }
}

export default Customer;
