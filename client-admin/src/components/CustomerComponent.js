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
      order: null
    };
  }

  render() {
    const customers = this.state.customers.map((item) => (
      <tr key={item._id} onClick={() => this.trCustomerClick(item)}>
        <td>{item._id}</td>
        <td>{item.username}</td>
        <td>{item.name}</td>
        <td>{item.email}</td>
        <td>{item.active ? 'Đang hoạt động' : 'Chưa kích hoạt'}</td>
        <td>
          {item.active === 0 ? (
            <button
              className="btn btn-link text-primary action-btn"
              onClick={() => this.lnkEmailClick(item)}
            >
              Email
            </button>
          ) : (
            <button
              className="btn btn-link text-danger action-btn"
              onClick={() => this.lnkDeactiveClick(item)}
            >
              Tạm khóa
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
        <h2 className="text-primary mb-4">Danh sách khách hàng</h2>
        <div className="table-responsive">
          <table className="table table-hover customer-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Tên đăng nhập</th>
                <th scope="col">Tên</th>
                <th scope="col">Email</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>{customers}</tbody>
          </table>
        </div>

        {this.state.orders.length > 0 && (
          <div className="mt-4">
            <h2>Đơn đặt xe</h2>
            <div className="table-responsive">
              <table className="table table-hover order-table">
                <thead>
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Ngày tạo</th>
                    <th scope="col">Tên khách hàng</th>
                    <th scope="col">Tổng cộng</th>
                    <th scope="col">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>{orders}</tbody>
              </table>
            </div>
          </div>
        )}

        {this.state.order && (
          <div className="mt-4">
            <h2>Chi tiết đơn</h2>
            <div className="table-responsive">
              <table className="table order-detail-table">
                <thead>
                  <tr>
                    <th scope="col">STT</th>
                    <th scope="col">Mã xe</th>
                    <th scope="col">Tên xe</th>
                    <th scope="col">Ảnh</th>
                    <th scope="col">Giá</th>
                    <th scope="col">Số lượng</th>
                    <th scope="col">Thành tiền</th>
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
    axios.get('/api/admin/customers', config).then((res) => {
      this.setState({ customers: res.data });
    }).catch((error) => {
      console.error('Error fetching customers:', error);
      alert('Không tải được khách hàng.');
    });
  }

  apiGetOrdersByCustID(cid) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios.get('/api/admin/orders/customer/' + cid, config).then((res) => {
      if (cid === this.selectedCustomer) this.setState({ orders: res.data });
    }).catch((error) => {
      console.error('Error fetching orders:', error);
      if (cid === this.selectedCustomer) this.setState({ orders: [] });
    });
  }

  apiPutCustomerDeactive(id) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios.put('/api/admin/customers/deactive/' + id, {}, config).then((res) => {
      if (res.data) {
        this.apiGetCustomers();
      } else {
        alert('Error! An error occurred. Please try again later.');
      }
    }).catch((error) => {
      console.error('Error deactivating customer:', error);
      alert('Không thể tạm khóa tài khoản.');
    });
  }

  apiGetCustomerSendmail(id) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios.get('/api/admin/customers/sendmail/' + id, config).then((res) => {
      if (res.data?.success) {
        alert('Đã gửi email kích hoạt.');
      } else {
        alert('Không gửi được email kích hoạt.');
      }
    }).catch((error) => {
      console.error('Error sending verification email:', error);
      alert('Chưa gửi được email kích hoạt. Hãy thử lại.');
    });
  }
}

export default Customer;