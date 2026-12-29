import { tr } from './Display';
import { Link } from 'react-router-dom';
import React, { Component } from 'react';

class Footer extends Component {
  render() {
    return (
      <footer className="admin-footer bg-dark text-white py-4">
        <div className="container">
          <div className="row">
            <div className="col-md-4 mb-3">
              <h5>{tr('Quản trị TPV Auto', 'TPV Auto admin')}</h5>
              <p>
                {tr('Quản lý khách hàng, kho xe và đơn đặt xe.', 'Manage customers, inventory and orders.')}
              </p>
            </div>
            <div className="col-md-4 mb-3">
              <h5>{tr('Truy cập nhanh', 'Shortcuts')}</h5>
              <ul className="list-unstyled">
                <li>
                  <Link to="/admin/customer" className="text-white text-decoration-none">
                    {tr('Khách hàng', 'Customers')}
                  </Link>
                </li>
                <li>
                  <Link to="/admin/order" className="text-white text-decoration-none">
                    {tr('Đơn hàng', 'Orders')}
                  </Link>
                </li>
                <li>
                  <Link to="/admin/product" className="text-white text-decoration-none">
                    Kho xe
                  </Link>
                </li>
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
