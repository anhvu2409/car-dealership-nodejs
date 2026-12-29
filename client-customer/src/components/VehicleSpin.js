import { useEffect, useRef, useState } from 'react';
import { tr } from './Display';
import sources from './spinSources.json';
import './vehicleSpin.css';

export function spinSources(car) {
  if (car.spinFrames?.length >= 8) {
    return car.spinFrames.map((id) => '/api/customer/gallery/' + id);
  }
  // Never substitute a showroom rendering for a privately listed or used car.
  if (car.sample && car.condition !== 'used' && Object.hasOwn(sources, car.name)) {
    return sources[car.name];
  }
  return [];
}

// Start with evenly spaced angles, then fill the gaps. Keep only display-sized
// frames in memory and stop fetching when the dialog closes.
function loadFrames(urls, onFrame, onError) {
  const queue = urls.map((_, i) => i);
  const stride = Math.max(1, Math.floor(urls.length / 8));
  queue.sort((a, b) => (a % stride) - (b % stride));
  const pending = new Set();
  function stop() {
    queue.length = 0;
    for (const img of pending) {
      img.onload = img.onerror = null;
      img.removeAttribute('src');
    }
    pending.clear();
  }
  function next() {
    if (!queue.length) return;
    const i = queue.shift();
    const img = new Image();
    pending.add(img);
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onerror = () => {
      stop();
      onError();
    };
    img.onload = () => {
      const frame = document.createElement('canvas');
      const scale = Math.min(1, 1080 / img.naturalWidth, 660 / img.naturalHeight);
      frame.width = Math.max(1, Math.round(img.naturalWidth * scale));
      frame.height = Math.max(1, Math.round(img.naturalHeight * scale));
      frame.getContext('2d').drawImage(img, 0, 0, frame.width, frame.height);
      pending.delete(img);
      onFrame(i, frame);
      next();
    };
    img.src = urls[i];
  }
  for (let i = 0; i < 3; i++) next();
  return stop;
}

function SpinDialog({ name, urls, close }) {
  const dialog = useRef(null);
  const screen = useRef(null);
  const drag = useRef(null);
  const frames = useRef([]);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [position, setPosition] = useState(0);
  const [playing, play] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const count = urls.length;
  const ready = loaded === count;
  const wrap = (n) => ((n % count) + count) % count;
  const factory = urls[0].startsWith('https:');

  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    frames.current = [];
    return loadFrames(urls, (i, frame) => {
      frames.current[i] = frame;
      setLoaded((n) => n + 1);
    }, () => setFailed(true));
  }, [urls, attempt]);
  useEffect(() => {
    if (!playing || !ready) return;
    const timer = setInterval(() => {
      if (!document.hidden) setPosition((n) => (n + 1) % count);
    }, 5400 / count);
    return () => clearInterval(timer);
  }, [playing, ready, count]);
  useEffect(() => {
    if (!loaded || failed) return;
    let i = position;
    while (!frames.current[i]) i = (i + count - 1) % count;
    const frame = frames.current[i];
    const canvas = screen.current;
    canvas.width = frame.width;
    canvas.height = frame.height;
    canvas.getContext('2d').drawImage(frame, 0, 0);
  }, [loaded, position, count, failed]);

  function go(n) {
    play(false);
    setPosition(wrap(n));
  }
  return (
    <dialog className="spin-dialog" ref={dialog} onClose={close} aria-label={name + ' 360°'}
      onKeyDown={(e) => {
        if (e.target.type === 'range' || !loaded || failed) return;
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          go(position + (e.key === 'ArrowRight' ? 1 : -1));
        }
      }}>
      <header>
        <div><strong>{name}</strong>
          <small>{factory
            ? tr('Ảnh minh họa từ hãng · Màu xe có thể khác', 'Manufacturer preview · Colour may vary')
            : tr('Ngoại thất 360°', 'Exterior 360°')}</small>
        </div>
        <button type="button" onClick={() => dialog.current.close()} aria-label={tr('Đóng', 'Close')}>×</button>
      </header>
      {failed ? (
        <div className="spin-error" role="alert">
          <p>{tr('Chưa tải được bộ ảnh 360°. Bạn vẫn có thể xem album xe.', 'Could not load the 360° view. The photo gallery is still available.')}</p>
          <button type="button" onClick={() => {
            setLoaded(0);
            setFailed(false);
            retry(attempt + 1);
          }}>{tr('Thử lại', 'Retry')}</button>
        </div>
      ) : (
        <>
          <div className="spin-stage">
            <canvas ref={screen} role="img" aria-label={name + ' · ' + Math.round(position * 360 / count) + '°'}
              onPointerDown={(e) => {
                if (!loaded || !e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                play(false);
                drag.current = { start: e.clientX, position, id: e.pointerId };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== e.pointerId) return;
                go(d.position + Math.round((e.clientX - d.start) * count / e.currentTarget.clientWidth));
              }}
              onLostPointerCapture={() => { drag.current = null; }}
            />
            {!loaded && <span className="spin-loader" />}
          </div>
          <div className="spin-status">
            {ready ? tr('Kéo ngang hoặc dùng phím ← → để xoay xe', 'Drag or use ← → to rotate')
              : tr('Đang tải ảnh ', 'Loading images ') + loaded + ' / ' + count}
          </div>
          <div className="spin-controls">
            <button type="button" disabled={!loaded} onClick={() => go(position - 1)} aria-label={tr('Góc trước', 'Previous angle')}>‹</button>
            <button type="button" className="spin-play" disabled={!ready} onClick={() => play(!playing)}
              aria-label={playing && ready ? tr('Tạm dừng', 'Pause') : tr('Tự xoay', 'Auto rotate')}>
              {playing && ready ? 'Ⅱ' : '▶'}
            </button>
            <button type="button" disabled={!loaded} onClick={() => go(position + 1)} aria-label={tr('Góc sau', 'Next angle')}>›</button>
            <input type="range" min="0" max={count - 1} value={position} disabled={!loaded}
              aria-label={tr('Góc xoay xe', 'Rotation angle')} aria-valuetext={Math.round(position * 360 / count) + '°'}
              onChange={(e) => go(Number(e.target.value))} />
            <span>{Math.round(position * 360 / count)}°</span>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function VehicleSpin({ car }) {
  const [active, open] = useState(null);
  const urls = spinSources(car);
  if (!urls.length) return null;
  return (
    <>
      <button type="button" className="spin-launch" onClick={() => open(urls)} aria-haspopup="dialog">
        <svg width="25" height="22" viewBox="0 0 28 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 4C5 4.6 2 6.8 2 10c0 3.8 5.4 6.5 12 6.5S26 13.8 26 10c0-3.2-3-5.4-8-6M10 13l4 3.5-4 3.5" />
        </svg>
        {tr('Xem 360°', 'View 360°')}
      </button>
      {active && <SpinDialog name={car.name} urls={active} close={() => open(null)} />}
    </>
  );
}
