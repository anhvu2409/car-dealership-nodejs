import { tr } from './Display';
import { Link } from 'react-router-dom';
import productImage from '../utils/productImage';
import money from '../utils/money';
import React, { Component } from 'react';
import MyContext from '../contexts/MyContext';
import withRouter from '../utils/withRouter';

class Cart extends Component {
  static contextType = MyContext;

  constructor(props) {
    super(props);
    this.state = {
      message: '',
    };
  }

  handleQuantityChange = (productId, newQuantity) => {
    if (newQuantity < 1) newQuantity = 1;
    if (newQuantity > 99) newQuantity = 99;
    this.context.updateCartQuantity(productId, newQuantity);
  };

  handleProceedToCheckout = () => {
    const { mycart } = this.context;
    if (mycart.length === 0) {
      this.setState({ message: tr('Giỏ hàng đang trống.', 'Your cart is empty.') });
      return;
    }
    const token = this.context.token;
    if (!token) {
      this.setState({ message: tr('Vui lòng đăng nhập để đặt xe.', 'Please sign in to place your order.') });
      this.props.navigate('/login', { state: { returnTo: '/checkout' } });
      return;
    }
    this.setState({ message: '' });
    this.props.navigate('/checkout');
  };

  render() {
    const { mycart = [], removeFromCart } = this.context;
    const { message } = this.state;
    const totalPrice = mycart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
      <div className="container my-5">
        <h2 className="mb-4 text-center text-primary">{tr('Giỏ hàng', 'Cart')}</h2>
        {this.context.cartError && (
          <p role="alert">
            {this.context.cartError}{' '}
            {this.context.cartBusy && (
              <button onClick={this.context.retryCart}>{tr('Thử lại', 'Retry')}</button>
            )}
          </p>
        )}
        {message && <div className="alert alert-warning text-center">{message}</div>}
        {mycart.length === 0 ? (
          <p className="text-center text-muted">
            {tr('Giỏ hàng đang trống.', 'Your cart is empty.')}{' '}
            <Link className="text-primary" to="/inventory">
              {tr('Chọn xe', 'Choose a car')}
            </Link>
          </p>
        ) : (
          <div className="card shadow-sm rounded-4 p-4">
            <div className="table-responsive">
              <table className="table align-middle text-center">
                <thead className="table-light">
                  <tr>
                    <th>{tr('Xe', 'Car')}</th>
                    <th>{tr('Đơn giá', 'Unit price')}</th>
                    <th>{tr('Số lượng', 'Quantity')}</th>
                    <th>{tr('Thành tiền', 'Subtotal')}</th>
                    <th>{tr('Thao tác', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {mycart.map((item) => (
                    <tr key={item._id}>
                      <td className="fw-semibold">
                        <Link to={'/product/' + item._id}>
                          <img alt="" src={productImage(item)} width="100" className="d-block mx-auto" />
                          {item.name}
                        </Link>
                        <Link className="d-block text-primary mt-2" to={'/buy?car=' + item._id}>
                          {tr('Liên hệ mua xe', 'Contact the dealer')}
                        </Link>
                      </td>
                      <td className="text-success">{money(item.price)}</td>
                      <td>
                        <input
                          type="number"
                          aria-label={tr('Số lượng ', 'Quantity ') + item.name}
                          className="form-control mx-auto text-center"
                          style={{ width: '80px', borderRadius: '0.5rem' }}
                          disabled={this.context.cartBusy}
                          value={item.quantity}
                          min="1"
                          max="99"
                          onChange={(e) => this.handleQuantityChange(item._id, parseInt(e.target.value) || 1)}
                        />
                      </td>
                      <td className="fw-bold text-success">{money(item.price * item.quantity)}</td>
                      <td>
                        <button
                          className="btn btn-outline-danger btn-sm rounded-pill"
                          disabled={this.context.cartBusy}
                          onClick={() => removeFromCart(item._id)}
                        >
                          {tr('Xóa', 'Remove')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="d-flex justify-content-between align-items-center border-top pt-4">
              <h5 className="mb-0">{tr('Tổng cộng', 'Total')}</h5>
              <h4 className="fw-bold text-success mb-0">{money(totalPrice)}</h4>
            </div>

            {!this.context.token && (
              <Link
                className="btn btn-outline-primary mt-3 w-100 rounded-pill"
                to={mycart.length === 1 ? '/buy?car=' + mycart[0]._id : '/buy'}
              >
                {tr('Liên hệ mua xe không cần đăng nhập', 'Contact dealer without signing in')}
              </Link>
            )}
            <button
              className="btn btn-primary mt-4 w-100 py-2 rounded-pill"
              disabled={this.context.cartBusy}
              onClick={this.handleProceedToCheckout}
            >
              {tr('Tiếp tục đặt xe', 'Proceed to checkout')}
            </button>
          </div>
        )}
      </div>
    );
  }
}

export default withRouter(Cart);
