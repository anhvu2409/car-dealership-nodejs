import { tr } from './Display';
import { Link } from 'react-router-dom';
import axios from 'axios';
import React, { Component } from 'react';
import withRouter from '../utils/withRouter';

class Activate extends Component {
  constructor(props) {
    super(props);
    this.state = {
      _id: '',
      token: '',
      message: '',
    };
  }

  handleChange = (e) => {
    this.setState({ [e.target.name]: e.target.value });
  };

  handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/customer/activate', {
        _id: this.state._id.trim(),
        token: this.state.token.trim(),
      });
      this.setState({ success: true, message: res.data.message });
    } catch (error) {
      this.setState({
        message: error.response?.data?.message || tr('Kích hoạt không thành công', 'Activation failed'),
      });
    }
  };

  render() {
    return (
      <div className="card mx-auto p-4 my-5" style={{ width: 'min(92%,480px)' }}>
        <h2>{tr('Kích hoạt tài khoản', 'Activate account')}</h2>
        {this.state.message && (
          <p role="status" className={this.state.success ? 'text-success' : 'text-danger'}>
            {this.state.message}
          </p>
        )}
        {this.state.success ? (
          <Link to="/login">{tr('Đăng nhập', 'Sign in')}</Link>
        ) : (
          <form onSubmit={this.handleSubmit}>
            <input
              className="form-control mb-2"
              type="text"
              name="_id"
              aria-label={tr('Mã khách hàng', 'Customer ID')}
              placeholder={tr('Mã khách hàng', 'Customer ID')}
              onChange={this.handleChange}
              required
            />
            <input
              className="form-control mb-2"
              type="text"
              name="token"
              aria-label={tr('Mã kích hoạt', 'Activation code')}
              placeholder={tr('Mã kích hoạt', 'Activation code')}
              onChange={this.handleChange}
              required
            />
            <button className="btn btn-warning" type="submit">
              {tr('Kích hoạt', 'Activate')}
            </button>
            <Link className="ms-3" to="/register">
              {tr('Gửi lại email kích hoạt', 'Resend activation email')}
            </Link>
          </form>
        )}
      </div>
    );
  }
}

export default withRouter(Activate);
