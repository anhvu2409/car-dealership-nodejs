import { useEffect, useRef, useState } from 'react';
import { tr } from './Display';

const fileOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

async function compress(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1200 / bitmap.width, 800 / bitmap.height);
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.84).split(',')[1];
  } finally {
    bitmap.close();
  }
}

export default function SpinEditor({ car, cars }) {
  const [files, select] = useState([]);
  const [index, choose] = useState(0);
  const [preview, show] = useState('');
  const [processing, wait] = useState(false);
  const [message, say] = useState('');
  const input = useRef(null);
  const mounted = useRef(false);
  const current = car.spinFrames || [];
  const count = files.length || current.length;
  const angle = Math.min(index, Math.max(0, count - 1));
  const busy = processing || cars.busy;
  const file = files[angle];
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    show(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function reset() {
    input.current.value = '';
    select([]);
    choose(0);
  }
  function pick(e) {
    const list = Array.from(e.target.files);
    say('');
    if (list.length && (list.length < 8 || list.length > 36 ||
        list.some((f) => !/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 6000000))) {
      reset();
      say(tr('Chọn 8–36 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 6 MB.',
        'Choose 8–36 JPG, PNG or WebP images, up to 6 MB each.'));
      return;
    }
    select(list.sort((a, b) => fileOrder.compare(a.name, b.name)));
    choose(0);
  }

  async function save(remove) {
    if (busy) return;
    if (current.length && !window.confirm(remove
      ? tr('Gỡ bộ ảnh 360° đã tải lên?', 'Remove the uploaded 360° set?')
      : tr('Thay toàn bộ ảnh 360° hiện tại?', 'Replace the current 360° set?'))) return;
    wait(true);
    try {
      const frames = [];
      let size = 0;
      if (!remove) {
        for (const image of files) {
          if (!mounted.current) return;
          say(tr('Đang nén ảnh ', 'Compressing ') + (frames.length + 1) + ' / ' + files.length);
          const data = await compress(image);
          size += data.length;
          if (size > 8000000) {
            say(tr('Bộ ảnh sau khi nén vượt 6 MB. Hãy giảm số ảnh hoặc độ phân giải.',
              'Compressed images exceed 6 MB. Reduce frame count or resolution.'));
            return;
          }
          frames.push(data);
        }
      }
      if (!mounted.current) return;
      say(tr('Đang lưu…', 'Saving…'));
      const ok = await cars.send('spin/' + car._id, { frames }, 'put');
      if (!mounted.current) return;
      if (ok) reset();
      say(ok ? tr('Đã cập nhật ảnh 360°.', '360° view updated.')
        : tr('Không thể lưu. Hãy thử lại.', 'Could not save. Please retry.'));
    } catch {
      say(tr('Không đọc được ảnh. Hãy kiểm tra lại tệp.', 'Could not read an image. Check your files.'));
    } finally {
      if (mounted.current) wait(false);
    }
  }

  return (
    <>
      <h3>{tr('Ngoại thất 360°', 'Exterior 360°')}</h3>
      <p>{tr('Chụp một vòng quanh xe theo cùng một chiều. Đặt tên 01, 02, 03… theo góc xoay, không lặp ảnh đầu. Nên dùng 24 hoặc 36 ảnh.',
        'Photograph a full turn in one direction. Number files 01, 02, 03… without repeating the first frame. Use 24 or 36 for best results.')}</p>
      {car.sample && <small>{tr('Xe mẫu có thể dùng ảnh hãng khi chưa có bộ ảnh riêng.',
        'Demo vehicles may use manufacturer previews when no custom set is uploaded.')}</small>}
      <form onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <label>
          {tr('Chọn 8–36 ảnh · Tối đa 6 MB sau khi nén tự động', 'Choose 8–36 photos · 6 MB total after automatic compression')}
          <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp"
            disabled={busy} onChange={pick} />
        </label>
        {!!count && (
          <label>
            {tr('Xem thử ', 'Preview ')}{angle + 1}/{count} {file?.name}
            <img style={{ width: '100%', maxWidth: 320, height: 150, objectFit: 'contain', background: 'white' }}
              src={file ? preview || undefined : '/api/customer/gallery/' + current[angle]} alt={car.name} />
            <input type="range" min="0" max={count - 1} value={angle} onChange={(e) => choose(Number(e.target.value))} />
          </label>
        )}
        <button disabled={busy || !files.length}>{tr('Lưu ảnh 360°', 'Save 360° view')}</button>
        {!!files.length && <button type="button" disabled={busy} onClick={() => { reset(); say(''); }}>
          {tr('Hủy chọn', 'Cancel selection')}
        </button>}
        {!!current.length && !files.length && <button type="button" disabled={busy} onClick={() => save(true)}>
          {tr('Gỡ bộ ảnh', 'Remove set')}
        </button>}
        <span role="status">{message}</span>
      </form>
    </>
  );
}
