import Display, { tr } from './Display';
import axios from 'axios';
import React, { Component } from 'react';
import MyContext from '../contexts/MyContext';

class Login extends Component {
  static contextType = MyContext; //Using this.context to access global state
  constructor(props) {
    super(props);
    this.state = {
      txtUsername: '',
      txtPassword: '',
      error: '',
      busy: false,
    };
  }
  render() {
    if (this.context.token === '') {
      return (
        <div className="admin-signin">
          <div className="admin-signin-card">
            <Display />
            <p className="admin-wordmark">TPV Auto</p>
            <h1>{tr('Đăng nhập quản trị', 'Admin sign-in')}</h1>
            {this.state.error && (
              <p role="alert" className="alert alert-danger">
                {this.state.error}
              </p>
            )}
            <form onSubmit={(e) => this.btnLoginClick(e)}>
              <div className="mb-3">
                <label className="form-label" htmlFor="admin-user">
                  {tr('Tên đăng nhập', 'Username')}
                </label>
                <input
                  className="form-control"
                  id="admin-user"
                  autoComplete="username"
                  required
                  type="text"
                  value={this.state.txtUsername}
                  onChange={(e) => {
                    this.setState({ txtUsername: e.target.value });
                  }}
                />
              </div>
              <div>
                <label className="form-label" htmlFor="admin-pass">
                  {tr('Mật khẩu', 'Password')}
                </label>
                <input
                  className="form-control"
                  id="admin-pass"
                  autoComplete="current-password"
                  required
                  type="password"
                  value={this.state.txtPassword}
                  onChange={(e) => {
                    this.setState({ txtPassword: e.target.value });
                  }}
                />
              </div>
              <button className="btn btn-primary w-100" type="submit" disabled={this.state.busy}>
                {this.state.busy ? tr('Đang đăng nhập…', 'Signing in…') : tr('Đăng nhập', 'Sign in')}
              </button>
            </form>
          </div>
        </div>
      );
    }
    return <div />;
  }
  //Event handlers
  btnLoginClick(e) {
    e.preventDefault();
    const username = this.state.txtUsername;
    const password = this.state.txtPassword;
    if (username && password) {
      const account = { username: username, password: password };
      this.apiLogin(account);
    } else {
      alert(tr('Nhập tên đăng nhập và mật khẩu', 'Enter a username and password'));
    }
  }

  //APIs
  apiLogin(account) {
    this.setState({ busy: true, error: '' });
    axios
      .post('/api/admin/login', account)
      .then((res) => {
        const result = res.data;
        if (result.success === true) {
          this.context.setToken(result.token);
          this.context.setUsername(account.username);
        } else {
          this.setState({ error: result.message });
        }
      })
      .catch((error) =>
        this.setState({
          error:
            error.response?.data?.message ||
            tr('Chưa kết nối được máy chủ. Vui lòng thử lại.', 'Could not connect to server. Please retry.'),
        }),
      )
      .finally(() => this.setState({ busy: false }));
  }
}

export default Login;
