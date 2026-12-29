import { tr } from './Display';
import { Icon } from './Showroom';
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
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const data = await api(path);
        if (active) set({ path, data, api });
      } catch (e) {
        if (active) set({ path, error: errorText(e), status: e.response?.status, api });
      } finally {
        loading = false;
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
export function ChatThread({ embedded = false, active = true }) {
  const { setToken } = useContext(MyContext);
  const { data, error, status, reload } = useData(active ? 'chat' : null, 5000);
  const api = useApi();
  const [draft, edit] = useState('');
  const [failure, fail] = useState('');
  const [busy, wait] = useState(false);
  const list = useRef();
  const input = useRef();
  const newest = data?.[data.length - 1]?._id;

  useEffect(() => {
    if (active && embedded) input.current?.focus();
  }, [active, embedded]);
  useEffect(() => {
    if (status === 401) setToken('');
  }, [setToken, status]);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [newest, active]);

  async function send(e) {
    e.preventDefault();
    const text = draft.trim();
    if (busy || !text) return;
    wait(true);
    fail('');
    try {
      await api('chat', 'post', { text });
      edit('');
      reload();
      input.current?.focus();
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }

  if (!active) return null;
  const sendLabel = tr('Gửi tin nhắn', 'Send message');
  const field = {
    ref: input,
    name: 'text',
    'aria-label': tr('Tin nhắn', 'Message'),
    placeholder: tr('Bạn muốn hỏi về xe nào?', 'Which car are you interested in?'),
    maxLength: 1000,
    required: true,
    readOnly: busy,
    value: draft,
    onChange: (e) => edit(e.target.value),
  };
  return (
    <>
      <div className="messages" ref={list} role="log" aria-label={tr('Tin nhắn với đại lý', 'Dealer messages')}>
        {!data && !error && <p>{tr('Đang tải tin nhắn…', 'Loading messages…')}</p>}
        {data?.length === 0 && (
          <div>
            <b>TPV Auto</b>
            <p>{tr('Bạn cần tư vấn xe nào? Hãy để lại câu hỏi tại đây nhé.', 'Which car can we help you with? Leave a message here.')}</p>
          </div>
        )}
        {data?.map((m) => (
          <div key={m._id} className={m.staff ? '' : 'mine'}>
            <small>
              {m.staff ? 'TPV Auto' : tr('Bạn', 'You')} · {new Date(m.createdAt).toLocaleString(tr('vi-VN', 'en-GB'))}
            </small>
            <br />
            {m.text}
          </div>
        ))}
        {error && (
          <p role="alert">
            {error}{' '}
            <button type="button" className={embedded ? 'luna-retry' : 'tp-btn'} onClick={reload}>
              {tr('Thử lại', 'Retry')}
            </button>
          </p>
        )}
      </div>
      <div className={embedded ? 'luna-compose' : undefined}>
        {failure && <p role="alert">{failure}</p>}
        <form onSubmit={send}>
          {embedded ? <input {...field} autoComplete="off" /> : <textarea {...field} />}
          <button className={embedded ? undefined : 'tp-btn'} disabled={busy || !draft.trim()} aria-label={sendLabel}>
            {embedded ? <Icon name="arrow" size={20} /> : sendLabel}
          </button>
        </form>
        {embedded && (
          <small role="status">
            {busy ? tr('Đang gửi…', 'Sending…') : tr('Bạn sẽ được thông báo khi nhân viên trả lời.', 'We’ll notify you when our team replies.')}
          </small>
        )}
      </div>
    </>
  );
}

export function Chat() {
  const { token } = useContext(MyContext);
  return (
    <main className="hub narrow">
      <h1>{tr('Trò chuyện với TPV', 'Chat with TPV')}</h1>
      <p>
        {tr(
          'Để lại câu hỏi. Bạn sẽ được thông báo khi nhân viên phản hồi.',
          'Leave a question. We will notify you when our team replies.',
        )}
      </p>
      <ChatThread key={token} />
    </main>
  );
}
