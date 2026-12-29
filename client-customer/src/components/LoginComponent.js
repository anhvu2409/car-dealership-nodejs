import { tr } from './Display';
import { Google } from './Portal';
import axios from 'axios';
import React, { Component } from 'react';
import MyContext from '../contexts/MyContext';
import withRouter from '../utils/withRouter';
import { Link, Navigate } from 'react-router-dom';

class Login extends Component {
  static contextType = MyContext;

  constructor(props) {
    super(props);
    this.state = {
      txtUsername: '',
      txtPassword: '',
      message: '',
      busy: false,
    };
  }

  componentWillUnmount() {
    this.request?.abort();
  }

  render() {
    const { embedded } = this.props;
    if (this.context.token === '') {
      return (
        <div className={embedded ? 'luna-signin' : 'container d-flex justify-content-center align-items-center vh-100'}>
          <div
            className={embedded ? 'card p-3' : 'card p-4 shadow-lg'}
            style={{ width: '100%', maxWidth: '400px', borderRadius: '15px' }}
          >
            {embedded ? (
              <p>{tr('Đăng nhập để nhắn trực tiếp với nhân viên TPV Auto.', 'Sign in to chat directly with the TPV Auto team.')}</p>
            ) : (
              <h2 className="text-center text-primary mb-4">{tr('Đăng nhập', 'Sign in')}</h2>
            )}
            {this.state.message && (
              <div className="alert alert-danger text-center p-2" role="alert">
                {this.state.message}
              </div>
            )}
            <form onSubmit={(e) => this.btnLoginClick(e)}>
              <div className="mb-3">
                <input
                  className="form-control form-control-lg"
                  type="text"
                  name="username"
                  autoFocus={embedded}
                  aria-label={tr('Tên đăng nhập', 'Username')}
                  autoComplete="username"
                  placeholder={tr('Tên đăng nhập', 'Username')}
                  value={this.state.txtUsername}
                  onChange={(e) => this.setState({ txtUsername: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <input
                  className="form-control form-control-lg"
                  type="password"
                  name="password"
                  aria-label={tr('Mật khẩu', 'Password')}
                  autoComplete="current-password"
                  placeholder={tr('Mật khẩu', 'Password')}
                  value={this.state.txtPassword}
                  onChange={(e) => this.setState({ txtPassword: e.target.value })}
                  required
                />
              </div>
              <div className="d-grid mb-3">
                <button className="btn btn-success btn-lg" type="submit" disabled={this.state.busy}>
                  {this.state.busy ? tr('Đang đăng nhập…', 'Signing in…') : tr('Đăng nhập', 'Sign in')}
                </button>
              </div>
            </form>
            <Google />
            <Link to="/forgot" className="text-center text-primary">
              {tr('Quên mật khẩu?', 'Forgot password?')}
            </Link>
            <p className="text-center mt-3 text-muted" style={{ fontSize: '0.9rem' }}>
              {tr('Bạn chưa có tài khoản?', 'New here?')}{' '}
              <Link to="/register" className="text-decoration-none text-primary">
                {tr('Đăng ký', 'Sign up')}
              </Link>
            </p>
            <Link to="/activate" className="text-center text-primary">
              {tr('Kích hoạt tài khoản', 'Activate account')}
            </Link>
          </div>
        </div>
      );
    }
    const target = this.props.location.state?.returnTo;
    return (
      <Navigate
        replace
        to={
          [
            '/chat',
            '/market',
            '/market?mine=1',
            '/market?post=1',
            '/checkout',
            '/profile',
            '/orders',
            '/requests',
          ].includes(target)
            ? target
            : '/home'
        }
      />
    );
  }

  btnLoginClick(e) {
    e.preventDefault();
    const username = this.state.txtUsername;
    const password = this.state.txtPassword;
    if (username && password) {
      const account = { username: username, password: password };
      this.apiLogin(account);
    } else {
      this.setState({ message: tr('Nhập tên đăng nhập và mật khẩu', 'Enter a username and password') });
    }
  }

  apiLogin(account) {
    if (this.state.busy) return;
    this.setState({ busy: true, message: '' });
    const request = new AbortController();
    this.request = request;
    axios
      .post('/api/customer/login', account, { signal: request.signal, timeout: 15000 })
      .then((res) => {
        if (request.signal.aborted) return;
        const result = res.data;
        if (result.success === true) {
          this.context.setToken(result.token);
          this.context.setUsername(result.customer.username);
          this.context.setCustomer(result.customer);
        } else {
          this.setState({ busy: false, message: result.message });
        }
      })
      .catch((error) => {
        if (request.signal.aborted) return;
        this.setState({
          busy: false,
          message:
            error.response?.data?.message ||
            tr('Chưa thể đăng nhập. Vui lòng thử lại.', 'Sign-in failed. Please try again.'),
        });
      });
  }
}

export default withRouter(Login);
