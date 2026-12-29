import { tr, english } from './Display';
import MyContext from '../contexts/MyContext';
import { ChatThread } from './Portal';
import Login from './LoginComponent';
import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useShowroom, Icon, fuelName, bodyName } from './Showroom';
import productImage from '../utils/productImage';
import money from '../utils/money';
import './assistant.css';

const endpoint = '/api/customer/assistant';
const labels = {
  local: tr('Tra cứu nội bộ', 'Local search'),
  luna: 'GPT-5.6 Luna',
  fallback: tr('Tra cứu nội bộ · AI tạm gián đoạn', 'Local search · AI temporarily unavailable'),
};
const suggestions = [
  tr('Xe gia đình 5 người dưới 900 triệu', 'Family car for 5 under 900 million VND'),
  tr('Xe nhỏ đi phố', 'Compact city cars'),
  tr('SUV dưới 1 tỷ', 'SUVs under 1 billion VND'),
  tr('Xe 7 chỗ', '7-seat cars'),
  tr('Đặt lịch lái thử', 'Book a test drive'),
  tr('Cách tính trả góp', 'How financing works'),
];
function Spark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M10 3C11.5 10 12 10.5 19 12C12 13.5 11.5 14 10 21C8.5 14 8 13.5 1 12C8 10.5 8.5 10 10 3ZM19 0Q19.6 4.4 24 5Q19.6 5.6 19 10Q18.4 5.6 14 5Q18.4 4.4 19 0Z" />
    </svg>
  );
}
function Result({ reply, close }) {
  return (
    <div className="luna-reply">
      <p>{reply.answer}</p>
      {reply.cars?.map((car) => (
        <Link key={car.id} to={'/product/' + car.id} onClick={close} className="luna-car">
          <img alt="" src={productImage({ _id: car.id })} />
          <span>
            <b>{car.name}</b>
            <small>
              {[
                bodyName(car.body),
                car.seats && car.seats + tr(' chỗ', ' seats'),
                fuelName(car.fuel),
                car.available === false ? tr('Tạm hết xe', 'Out of stock') : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
            <strong>
              {money(car.price)}
              {car.sample ? tr(' · Mẫu', ' · Demo') : ''}
            </strong>
          </span>
        </Link>
      ))}
      {reply.action && (
        <Link onClick={close} className="luna-action" to={reply.action.to}>
          {reply.action.label} →
        </Link>
      )}
    </div>
  );
}
export default function Assistant() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const { token } = useContext(MyContext);
  const [staff, setStaff] = useState(false);
  const { cars } = useShowroom();
  const current = cars.find((c) => pathname === '/product/' + c._id);
  const [open, toggle] = useState(false),
    [draft, edit] = useState(''),
    [mode, setMode] = useState('');
  const [items, setItems] = useState([]),
    [busy, wait] = useState(false);
  const input = useRef(),
    history = useRef(),
    launcher = useRef(),
    active = useRef(),
    last = useRef([]);
  useEffect(() => {
    last.current = [];
    toggle(false);
  }, [pathname]);
  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get('chat') !== 'staff') return;
    setStaff(true);
    toggle(true);
    params.delete('chat');
    navigate({ pathname, search: params.toString() }, { replace: true, state });
  }, [pathname, search, state, navigate]);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!open || staff) return;
    input.current?.focus();
    const signal = new AbortController();
    axios
      .get(endpoint, { signal: signal.signal, timeout: 5000 })
      .then(({ data }) => {
        if (!signal.signal.aborted) setMode(data.mode);
      })
      .catch(() => {
        if (!signal.signal.aborted) setMode('unknown');
      });
    return () => signal.abort();
  }, [open, staff]);
  useEffect(() => {
    if (open && history.current) history.current.scrollTop = items.length ? history.current.scrollHeight : 0;
  }, [items, busy, open, staff]);
  function close() {
    toggle(false);
    launcher.current?.focus();
  }
  function clear() {
    active.current?.abort();
    active.current = null;
    last.current = [];
    setItems([]);
    edit('');
    wait(false);
    input.current?.focus();
  }
  async function ask(value) {
    const question = value.trim();
    if (!question || busy || active.current) return;
    const request = new AbortController();
    active.current = request;
    edit('');
    wait(true);
    setItems((rows) => [...rows.slice(-28), { question }]);
    const context =
      current && (!last.current.length || /xe này|this car/i.test(question)) ? [current._id] : last.current;
    try {
      const { data } = await axios.post(
        endpoint,
        {
          question,
          context,
          ...(english ? { lang: 'en' } : {}),
          localOnly: mode !== 'luna' && mode !== 'fallback',
        },
        { timeout: 22000, signal: request.signal },
      );
      if (request.signal.aborted) return;
      if (!data?.answer) throw new Error('empty reply');
      if (data.cars?.length) last.current = data.cars.map((c) => c.id);
      if (data.mode !== 'local' || mode !== 'luna') setMode(data.mode);
      setItems((rows) => [...rows, { reply: data }]);
    } catch (e) {
      if (!request.signal.aborted)
        setItems((rows) => [
          ...rows,
          {
            failed: question,
            reply: {
              answer:
                e.response?.data?.message ||
                tr(
                  'Chưa kết nối được trợ lý. Bạn thử lại hoặc chọn Gặp nhân viên nhé.',
                  'Could not reach the advisor. Retry or contact our team.',
                ),
            },
          },
        ]);
    } finally {
      if (active.current === request) {
        active.current = null;
        wait(false);
        input.current?.focus();
      }
    }
  }
  return (
    <div
      className="luna"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <section
        hidden={!open}
        id="tpv-assistant"
        className="luna-panel"
        role="dialog"
        aria-label={staff ? tr('Nhân viên TPV Auto', 'TPV Auto team') : tr('Trợ lý TPV Auto', 'TPV Auto advisor')}
      >
        <header>
          {staff ? (
            <>
              <button type="button" className="luna-back" onClick={() => setStaff(false)}
                aria-label={tr('Quay lại TPV AI', 'Back to TPV AI')}>
                ← TPV AI
              </button>
              <div className="luna-title">
                <b>{tr('Nhân viên TPV Auto', 'TPV Auto team')}</b>
                <small>{tr('Nhắn trực tiếp với đại lý', 'Direct dealer chat')}</small>
              </div>
            </>
          ) : (
            <>
              <div className="luna-mark">
                <Spark />
              </div>
              <div className="luna-title">
                <b>TPV AI</b>
                <small>{tr('Chuyên viên tư vấn ô tô', 'Automotive advisor')}</small>
                <small>
                  {labels[mode] ||
                    (mode
                      ? tr('Chưa xác định kết nối', 'Connection unknown')
                      : tr('Đang kết nối…', 'Connecting…'))}
                </small>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label={tr('Xóa trò chuyện', 'Clear chat')}
                  title={tr('Xóa trò chuyện', 'Clear chat')}
                >
                  ↺
                </button>
              )}
            </>
          )}
          <button type="button" onClick={close} aria-label={tr('Đóng trợ lý', 'Close advisor')}>
            <Icon name="close" />
          </button>
        </header>
        {token ? (
          <ChatThread key={token} active={open && staff} />
        ) : (
          open && staff && <Login embedded />
        )}
        {open && !staff && (
          <>
            <div
              className="luna-feed"
              ref={history}
              role="log"
              aria-live="polite"
              aria-label={tr('Nội dung trò chuyện', 'Conversation')}
            >
              <div className="luna-reply">
                <p>
                  {tr(
                    'Chào bạn! Mình là TPV AI. Bạn đi mấy người, thường đi phố hay đi xa và dự tính chi bao nhiêu? Mình có thể chọn xe và so sánh giúp bạn.',
                    'Hi! I can help you find cars within budget, compare models and use TPV Auto.',
                  )}
                </p>
              </div>
              {items.map((row, index) =>
                row.question ? (
                  <p key={index} className="luna-question">
                    {row.question}
                  </p>
                ) : (
                  <div key={index}>
                    <Result reply={row.reply} close={close} />
                    {row.failed && (
                      <button className="luna-retry" onClick={() => ask(row.failed)} disabled={busy}>
                        {tr('Thử lại', 'Retry')}
                      </button>
                    )}
                  </div>
                ),
              )}
              {busy && (
                <div className="luna-wait" role="status">
                  {tr('Đang tìm thông tin…', 'Looking up information…')}
                </div>
              )}
              {!busy && (
                <div className="luna-chips">
                  {current && (
                    <button onClick={() => ask(tr('Thông tin và giá xe này', 'Specs and price for this car'))}>
                      {tr('Hỏi về', 'Ask about')} {current.name}
                    </button>
                  )}
                  {(items.length
                    ? [
                        ...(last.current.length > 1 ? [tr('So sánh các xe trên', 'Compare these cars')] : []),
                        tr('Tìm xe 5 chỗ', 'Find a 5-seat car'),
                        tr('Đặt lịch lái thử', 'Book a test drive'),
                      ]
                    : suggestions
                  ).map((s) => (
                    <button key={s} onClick={() => ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="luna-compose">
              <div className="luna-info">
                <button type="button" onClick={() => setStaff(true)}>
                  <Icon name="chat" size={16} />
                  {tr('Gặp nhân viên', 'Talk to our team')}
                </button>
                <small>
                  {mode === 'local'
                    ? tr('Chỉ tra cứu tại TPV', 'Search TPV only')
                    : tr('Câu hỏi có thể gửi tới OpenAI', 'Questions may be sent to OpenAI')}
                </small>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ask(draft);
                }}
              >
                <input
                  ref={input}
                  value={draft}
                  onChange={(e) => edit(e.target.value)}
                  maxLength="500"
                  autoComplete="off"
                  aria-label={tr('Câu hỏi về xe hoặc TPV Auto', 'Ask about cars or TPV Auto')}
                  placeholder={tr('Bạn đang tìm xe gì?', 'What are you looking for?')}
                />
                <button disabled={busy || !draft.trim()} aria-label={tr('Gửi câu hỏi', 'Send question')}>
                  <Icon name="arrow" size={20} />
                </button>
              </form>
              <small>
                {tr(
                  'Không gửi thông tin cá nhân hoặc mã xác nhận.',
                  'Do not share personal data or verification codes.',
                )}
              </small>
            </div>
          </>
        )}
      </section>
      <button
        type="button"
        ref={launcher}
        className="luna-launch"
        aria-expanded={open}
        aria-controls={open ? 'tpv-assistant' : undefined}
        aria-label={
          open
            ? tr('Thu gọn trợ lý', 'Minimize advisor')
            : staff
              ? tr('Mở chat nhân viên', 'Open team chat')
              : tr('Mở trợ lý TPV Auto', 'Open TPV Auto advisor')
        }
        onClick={() => toggle((v) => !v)}
      >
        {open ? (
          <Icon name="down" />
        ) : (
          <>
            {staff ? <Icon name="chat" /> : <Spark />}
            <span>{staff ? tr('Nhân viên', 'Our team') : 'TPV AI'}</span>
          </>
        )}
      </button>
    </div>
  );
}
