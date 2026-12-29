import { tr } from './Display';
import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import './portal.css';

export function useApi() {
  const { token } = useContext(MyContext);
  return useCallback(
    async (path, method = 'get', data) => {
      const headers = token ? { Authorization: 'Bearer ' + token } : {};
      return (await axios({ url: '/api/customer/' + path, method, data, headers })).data;
    },
    [token],
  );
}
export const errorText = (e) =>
  e.response?.data?.message ||
  e.userMessage ||
  tr('Chưa thể kết nối. Hãy thử lại.', 'Could not connect. Please try again.');
export function useData(path, interval = 0) {
  const api = useApi();
  const [state, set] = useState({});
  const [count, change] = useState(0);
  const reload = useCallback(() => change((c) => c + 1), []);
  useEffect(() => {
    if (!path) return;
    let active = true;
    async function load() {
      try {
        const data = await api(path);
        if (active) set({ path, data, api });
      } catch (e) {
        if (active) set({ path, error: errorText(e), api });
      }
    }
    load();
    const timer =
      interval &&
      setInterval(() => {
        if (!document.hidden) load();
      }, interval);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [api, path, count, interval]);
  return { ...(state.path === path && state.api === api ? state : {}), reload };
}
const Site = createContext({});
export const useSite = () => useContext(Site);
export function Portal({ children }) {
  const { token } = useContext(MyContext);
  const { data, error: siteError, reload: reloadSite } = useData('site');
  const activity = useData(token ? 'activity' : null, 60000);
  return (
    <Site.Provider
      value={{
        content: data?.content || [],
        reviews: data?.reviews || [],
        reviewStats: data?.reviewStats,
        siteLoading: !data && !siteError,
        siteError,
        reloadSite,
        google: data?.google,
        activity,
      }}
    >
      {children}
    </Site.Provider>
  );
}
export function readFile(file) {
  if (!file?.size) return Promise.resolve(undefined);
  if (file.size > 512000)
    return Promise.reject({
      userMessage: tr('Vui lòng chọn ảnh tối đa 500 KB.', 'Select a photo up to 500 KB.'),
    });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export function Google() {
  const { google } = useSite();
  const context = useContext(MyContext);
  const api = useApi(),
    target = useRef();
  const [error, fail] = useState('');
  useEffect(() => {
    if (!google) return;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
      if (!target.current) return;
      window.google.accounts.id.initialize({
        client_id: google,
        callback: async ({ credential }) => {
          try {
            const result = await api('google', 'post', { credential });
            context.setToken(result.token);
            context.setUsername(result.customer.username);
            context.setCustomer(result.customer);
          } catch (e) {
            fail(errorText(e));
          }
        },
      });
      window.google.accounts.id.renderButton(target.current, { theme: 'outline', size: 'large' });
    };
    script.onerror = () => fail(tr('Không thể tải đăng nhập Google.', 'Could not load Google sign-in.'));
    document.head.appendChild(script);
    return () => script.remove();
  }, [google, api, context]);
  return (
    <div>
      {error}
      <div ref={target} />
    </div>
  );
}
export function Reset() {
  const api = useApi();
  const [step, set] = useState(0),
    [message, say] = useState(''),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    try {
      const result = await api(step ? 'reset' : 'forgot', 'post', form);
      say(result.message);
      set(step + 1);
    } catch (err) {
      say(errorText(err));
    } finally {
      wait(false);
    }
  }
  return (
    <main className="hub narrow">
      <h1>{tr('Đặt lại mật khẩu', 'Reset password')}</h1>
      {step < 2 && (
        <form onSubmit={submit}>
          <label>
            {tr('Email đã đăng ký', 'Registered email')}
            <input name="email" type="email" readOnly={step === 1} required />
          </label>
          {step === 1 && (
            <>
              <label>
                {tr('Mã xác nhận', 'Verification code')}
                <input
                  name="code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                />
              </label>
              <label>
                {tr('Mật khẩu mới', 'New password')}
                <input type="password" autoComplete="new-password" minLength="8" name="password" required />
              </label>
            </>
          )}
          <button className="tp-btn" disabled={busy}>
            {step ? tr('Đổi mật khẩu', 'Change password') : tr('Gửi mã xác nhận', 'Send code')}
          </button>
          {step === 1 && (
            <button
              type="button"
              onClick={() => {
                set(0);
                say('');
              }}
            >
              {tr('Nhập lại email hoặc gửi lại mã', 'Re-enter email or resend code')}
            </button>
          )}
        </form>
      )}
      <p role="status">{message}</p>
      <Link to="/login">{tr('Quay lại đăng nhập', 'Back to sign-in')}</Link>
    </main>
  );
}
export function Chat() {
  const { data, error, reload } = useData('chat', 5000),
    api = useApi();
  const [message, say] = useState(''),
    [busy, wait] = useState(false);
  const list = useRef();
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [data?.length]);
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    wait(true);
    try {
      await api('chat', 'post', { text: form.elements.text.value });
      form.reset();
      reload();
      say('');
    } catch (e) {
      say(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <main className="hub narrow">
      <h1>{tr('Trò chuyện với TPV', 'Chat with TPV')}</h1>
      <p>
        {tr(
          'Để lại câu hỏi. Bạn sẽ được thông báo khi nhân viên phản hồi.',
          'Leave a question. We will notify you when our team replies.',
        )}
      </p>
      <div className="messages" ref={list}>
        {data?.map((m) => (
          <div key={m._id} className={m.staff ? '' : 'mine'}>
            <small>
              {m.staff ? 'TPV Auto' : tr('Bạn', 'You')} · {new Date(m.createdAt).toLocaleString('vi-VN')}
            </small>
            <br />
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <textarea
          aria-label={tr('Tin nhắn', 'Message')}
          name="text"
          placeholder={tr('Bạn muốn hỏi về xe nào?', 'Which car are you interested in?')}
          maxLength="1000"
          required
        />
        <button className="tp-btn" disabled={busy}>
          {tr('Gửi tin nhắn', 'Send message')}
        </button>
      </form>
      <p role="status">{message || error}</p>
    </main>
  );
}
