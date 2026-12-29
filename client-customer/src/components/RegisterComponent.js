import { tr } from './Display';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function Register() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const account = Object.fromEntries(new FormData(form));
    account.email = account.email.trim();
    setBusy(true);
    setResult(null);
    try {
      const { data } = await axios.post('/api/customer/register', account);
      setResult(data);
      if (data.success) form.reset();
    } catch (error) {
      const response = error.response?.data;
      setResult({
        fields: response?.fields,
        pending: response?.pending,
        message:
          response?.message || tr('Chưa thể đăng ký. Vui lòng thử lại.', 'Could not sign up. Please retry.'),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container py-5">
      <section className="card p-4 shadow-sm mx-auto" style={{ maxWidth: 460 }}>
        <h1 className="h3">{tr('Tạo tài khoản', 'Create account')}</h1>
        {result && !result.fields && (
          <p role="status" className={result.success ? 'alert alert-success' : 'alert alert-danger'}>
            {result.message}
          </p>
        )}
        {result?.success ? (
          <Link className="btn btn-primary" to="/activate">
            {tr('Kích hoạt tài khoản', 'Activate account')}
          </Link>
        ) : (
          <form
            onSubmit={submit}
            onChange={() => {
              if (result) setResult(null);
            }}
          >
            <p className="text-secondary">
              {tr(
                'Chưa nhận email kích hoạt? Nhập lại tên đăng nhập, mật khẩu và email đã đăng ký để yêu cầu gửi lại.',
                'No activation email? Enter your original username, password and email to request a new one.',
              )}
            </p>
            <fieldset disabled={busy}>
              <label className="w-100 mb-3">
                {tr('Tên đăng nhập', 'Username')}
                <input
                  className="form-control"
                  name="username"
                  autoComplete="username"
                  required
                  aria-invalid={!!result?.fields?.username}
                  aria-describedby={result?.fields?.username ? 'username-error' : undefined}
                />
              </label>
              {result?.fields?.username && (
                <p className="text-danger" id="username-error" role="alert">
                  {result.fields.username}
                </p>
              )}
              <label className="w-100 mb-3">
                {tr('Mật khẩu', 'Password')}
                <input
                  className="form-control"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                />
              </label>
              <label className="w-100 mb-3">
                Email
                <input
                  className="form-control"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  aria-invalid={!!result?.fields?.email}
                  aria-describedby={result?.fields?.email ? 'email-error' : undefined}
                />
              </label>
              {result?.fields?.email && (
                <p className="text-danger" id="email-error" role="alert">
                  {result.fields.email}
                </p>
              )}
              <label className="w-100 mb-3">
                {tr('Họ tên (tùy chọn)', 'Full name (optional)')}
                <input className="form-control" name="name" autoComplete="name" />
              </label>
              <label className="w-100 mb-3">
                {tr('Số điện thoại (tùy chọn)', 'Phone number (optional)')}
                <input className="form-control" type="tel" name="phone" autoComplete="tel" />
              </label>
              <button className="btn btn-primary w-100" type="submit">
                {busy
                  ? tr('Vui lòng đợi…', 'Please wait…')
                  : result?.pending
                    ? tr('Gửi lại email kích hoạt', 'Resend activation email')
                    : tr('Đăng ký hoặc gửi lại mã', 'Sign up or resend code')}
              </button>
            </fieldset>
          </form>
        )}
        <Link className="mt-3" to="/login">
          {tr('Quay lại đăng nhập', 'Back to sign-in')}
        </Link>
      </section>
    </main>
  );
}
