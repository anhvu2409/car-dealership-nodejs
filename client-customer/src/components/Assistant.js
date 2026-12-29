import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useShowroom, Icon, fuelName, bodyName } from './Showroom';
import productImage from '../utils/productImage';
import money from '../utils/money';
import './assistant.css';

const endpoint = '/api/customer/assistant';
const labels = {
  local: 'Tra cứu nội bộ',
  luna: 'GPT-5.6 Luna',
  fallback: 'Tra cứu nội bộ · AI tạm gián đoạn',
};
const suggestions = ['SUV dưới 1 tỷ', 'Xe 7 chỗ', 'Đặt lịch lái thử', 'Cách tính trả góp'];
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
                car.seats && car.seats + ' chỗ',
                fuelName(car.fuel),
                car.available === false ? 'Tạm hết xe' : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
            <strong>
              {money(car.price)}
              {car.sample ? ' · Mẫu' : ''}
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
  const { pathname } = useLocation();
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
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!open) return;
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
  }, [open]);
  useEffect(() => {
    if (open && history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [items, busy, open]);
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
    const context = current ? [current._id] : last.current;
    try {
      const { data } = await axios.post(
        endpoint,
        { question, context, localOnly: mode !== 'luna' && mode !== 'fallback' },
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
                'Chưa kết nối được trợ lý. Bạn thử lại hoặc chọn Gặp nhân viên nhé.',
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
  if (pathname === '/chat') return null;
  return (
    <div
      className="luna"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      {open && (
        <section id="tpv-assistant" className="luna-panel" role="dialog" aria-label="Trợ lý TPV Auto">
          <header>
            <div className="luna-mark">
              <Spark />
            </div>
            <div className="luna-title">
              <b>Trợ lý TPV Auto</b>
              <small>{labels[mode] || (mode ? 'Chưa xác định kết nối' : 'Đang kết nối…')}</small>
            </div>
            {items.length > 0 && (
              <button type="button" onClick={clear} aria-label="Xóa trò chuyện" title="Xóa trò chuyện">
                ↺
              </button>
            )}
            <button type="button" onClick={close} aria-label="Đóng trợ lý">
              <Icon name="close" />
            </button>
          </header>
          <div
            className="luna-feed"
            ref={history}
            role="log"
            aria-live="polite"
            aria-label="Nội dung trò chuyện"
          >
            <div className="luna-reply">
              <p>
                Chào bạn! Mình có thể giúp tìm xe theo ngân sách, so sánh các mẫu và hướng dẫn sử dụng TPV
                Auto.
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
                      Thử lại
                    </button>
                  )}
                </div>
              ),
            )}
            {busy && (
              <div className="luna-wait" role="status">
                Đang tìm thông tin…
              </div>
            )}
            {!busy && (
              <div className="luna-chips">
                {current && (
                  <button onClick={() => ask('Thông tin và giá xe này')}>Hỏi về {current.name}</button>
                )}
                {(items.length ? ['Tìm xe 5 chỗ', 'Đặt lịch lái thử'] : suggestions).map((s) => (
                  <button key={s} onClick={() => ask(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="luna-compose">
            <div className="luna-info">
              <Link to="/chat" onClick={close}>
                Gặp nhân viên ↗
              </Link>
              <small>{mode === 'local' ? 'Chỉ tra cứu tại TPV' : 'Câu hỏi có thể gửi tới OpenAI'}</small>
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
                aria-label="Câu hỏi về xe hoặc TPV Auto"
                placeholder="Bạn đang tìm xe gì?"
              />
              <button disabled={busy || !draft.trim()} aria-label="Gửi câu hỏi">
                <Icon name="arrow" size={20} />
              </button>
            </form>
            <small>Không gửi thông tin cá nhân hoặc mã xác nhận.</small>
          </div>
        </section>
      )}
      <button
        type="button"
        ref={launcher}
        className="luna-launch"
        aria-expanded={open}
        aria-controls={open ? 'tpv-assistant' : undefined}
        aria-label={open ? 'Thu gọn trợ lý' : 'Mở trợ lý TPV Auto'}
        onClick={() => toggle((v) => !v)}
      >
        {open ? (
          <Icon name="down" />
        ) : (
          <>
            <Spark />
            <span>Hỏi TPV</span>
          </>
        )}
      </button>
    </div>
  );
}
