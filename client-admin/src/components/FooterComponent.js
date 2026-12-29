import { Link } from 'react-router-dom';
import React, { Component } from 'react';

class Footer extends Component {
  render() {
    return (
      <footer className="admin-footer bg-dark text-white py-4">
        <div className="container">
          <div className="row">
            <div className="col-md-4 mb-3">
              <h5>Quản trị TPV Auto</h5>
              <p>Quản lý khách hàng, kho xe và đơn đặt xe.</p>
            </div>
            <div className="col-md-4 mb-3">
              <h5>Truy cập nhanh</h5>
              <ul className="list-unstyled">
                <li><Link to="/admin/customer" className="text-white text-decoration-none">Khách hàng</Link></li>
                <li><Link to="/admin/order" className="text-white text-decoration-none">Đơn hàng</Link></li>
                <li><Link to="/admin/product" className="text-white text-decoration-none">Kho xe</Link></li>
              </ul>
            </div>

          </div>
          <div className="text-center border-top pt-3 mt-3">
            <p>&copy; {new Date().getFullYear()} TPV Auto. </p>
          </div>
        </div>
      </footer>
    );
  }
}

export default Footer;