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
                message: response?.message || 'Chưa thể đăng ký. Vui lòng thử lại.'
            });
        } finally {
            setBusy(false);
        }
    }

    return <main className="container py-5">
        <section className="card p-4 shadow-sm mx-auto" style={{ maxWidth: 460 }}>
            <h1 className="h3">Tạo tài khoản</h1>
            {result && !result.fields && <p role="status" className={result.success ? 'alert alert-success' : 'alert alert-danger'}>
                {result.message}
            </p>}
            {result?.success ? <Link className="btn btn-primary" to="/activate">Kích hoạt tài khoản</Link> :
                <form onSubmit={submit} onChange={() => { if (result) setResult(null); }}>
                    <p className="text-secondary">Chưa nhận email kích hoạt? Nhập lại tên đăng nhập, mật khẩu và email đã đăng ký để yêu cầu gửi lại.</p>
                    <fieldset disabled={busy}>
                        <label className="w-100 mb-3">Tên đăng nhập
                            <input className="form-control" name="username" autoComplete="username" required
                                aria-invalid={!!result?.fields?.username} aria-describedby={result?.fields?.username ? 'username-error' : undefined} />
                        </label>
                        {result?.fields?.username && <p className="text-danger" id="username-error" role="alert">{result.fields.username}</p>}
                        <label className="w-100 mb-3">Mật khẩu
                            <input className="form-control" type="password" name="password" autoComplete="new-password" required />
                        </label>
                        <label className="w-100 mb-3">Email
                            <input className="form-control" type="email" name="email" autoComplete="email" required
                                aria-invalid={!!result?.fields?.email} aria-describedby={result?.fields?.email ? 'email-error' : undefined} />
                        </label>
                        {result?.fields?.email && <p className="text-danger" id="email-error" role="alert">{result.fields.email}</p>}
                        <label className="w-100 mb-3">Họ tên (tùy chọn)
                            <input className="form-control" name="name" autoComplete="name" />
                        </label>
                        <label className="w-100 mb-3">Số điện thoại (tùy chọn)
                            <input className="form-control" type="tel" name="phone" autoComplete="tel" />
                        </label>
                        <button className="btn btn-primary w-100" type="submit">
                            {busy ? 'Vui lòng đợi…' : result?.pending ? 'Gửi lại email kích hoạt' : 'Đăng ký hoặc gửi lại mã'}
                        </button>
                    </fieldset>
                </form>}
            <Link className="mt-3" to="/login">Quay lại đăng nhập</Link>
        </section>
    </main>;
}
