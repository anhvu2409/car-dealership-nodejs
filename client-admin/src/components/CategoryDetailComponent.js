import { useState } from 'react';
import axios from 'axios';

export default function CategoryDetail({ item, token, onNew, onSaved }) {
  const [name, setName] = useState(item?.name || '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save(method) {
    if (busy) return;
    if (method === 'delete' && !window.confirm('Xóa “' + item.name + '”?')) return;
    setBusy(true);
    setMessage('');
    try {
      const { data } = await axios.request({
        method, url: '/api/admin/categories' + (item ? '/' + item._id : ''),
        data: method === 'delete' ? undefined : { name: name.trim() },
        headers: { Authorization: 'Bearer ' + token }
      });
      if (!data) throw new Error('Category could not be saved.');
      setName('');
      await onSaved();
      setMessage('Đã lưu thay đổi.');
    } catch (err) { setMessage(err.response?.data?.message || 'Chưa lưu được thay đổi. Hãy thử lại.'); }
    finally { setBusy(false); }
  }
  return <form className="card p-4" onSubmit={e => { e.preventDefault(); save(item ? 'put' : 'post'); }}>
    <h2>{item ? 'Sửa danh mục' : 'Thêm danh mục'}</h2>
    <label>Tên danh mục<input className="form-control my-2" required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
    <div className="d-flex flex-wrap gap-2"><button className="btn btn-primary" disabled={!name.trim() || busy}>{item ? 'Lưu thay đổi' : 'Thêm danh mục'}</button>
    {item && <><button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={onNew}>Tạo danh mục</button>
      <button type="button" className="btn btn-outline-danger" disabled={busy} onClick={() => save('delete')}>Xóa</button></>}</div>
    {message && <p role="status" className="mt-3 mb-0">{message}</p>}
  </form>;
}
