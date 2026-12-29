import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import Operations from './Operations';
import MyContext from '../contexts/MyContext';
jest.mock('axios', () => jest.fn());

function open(role, section) {
  axios.mockImplementation(async ({ url }) => {
    if (url.includes('/summary')) return { data: { role } };
    if (url.includes('/catalog')) return { data: [{ _id: '123', name: 'Demo' }] };
    return { data: [] };
  });
  render(
    <MyContext.Provider value={{ token: 'session' }}>
      <MemoryRouter initialEntries={['/admin/ops/' + section]}>
        <Routes>
          <Route path="/admin/ops/:section" element={<Operations role={role} />} />
        </Routes>
      </MemoryRouter>
    </MyContext.Provider>,
  );
}
test('sales staff can access the calendar and chat but cannot see other team controls', async () => {
  open('sales', 'staff');
  expect(await screen.findByRole('heading', { name: 'Lịch hẹn' })).toBeInTheDocument();
  expect(screen.queryByText('Nhân viên')).toBeNull();
  expect(screen.getByRole('link', { name: 'Tin nhắn' })).toBeInTheDocument();
});
test('fleet form sends selected vehicle and VIN to the protected API', async () => {
  open('admin', 'fleet');
  const vin = await screen.findByLabelText(/VIN · 17/);
  fireEvent.change(vin, { target: { value: 'JH4KA8260MC000001' } });
  fireEvent.change(screen.getByLabelText(/Giá nhập/), { target: { value: '300000000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Nhập xe' }));
  await waitFor(() =>
    expect(axios).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/admin/stock',
        method: 'post',
        headers: { 'x-access-token': 'session' },
        data: { product: '123', cost: '300000000', vin: 'JH4KA8260MC000001' },
      }),
    ),
  );
});

test('moderators see the review queue without payment or management tools', async () => {
  open('moderator', 'posts');
  expect(await screen.findByRole('button', { name: 'Chờ duyệt' })).toBeInTheDocument();
  expect(screen.queryByText('Chờ thu phí')).toBeNull();
  expect(screen.queryByText('Nhân viên')).toBeNull();
});

test('managers can publish a part with its price and switch to long-form news', async () => {
  open('manager', 'content');
  const type = await screen.findByRole('combobox', { name: /^Loại/ });
  const fill = (input, value) => fireEvent.change(input, { target: { value } });
  fill(type, 'news');
  expect(screen.getByLabelText('Nội dung')).toHaveAttribute('maxlength','20000');
  fill(type, 'part');
  fill(screen.getByLabelText('Chuyên mục'), 'Ngoại thất');
  fill(screen.getByLabelText('Tiêu đề'), 'Mâm xe');
  fill(screen.getByLabelText('Nội dung'), 'Mô tả');
  fill(screen.getByLabelText('Mã phụ tùng'), 'P100');
  fill(screen.getByLabelText(/Giá niêm yết/), '100000');
  expect(screen.getByLabelText(/Ảnh ·/)).toBeRequired();
  const form = screen.getByRole('button', { name: 'Đăng mới' }).form;
  const file = new File(['preview'], 'wheel.jpg', {type:'image/jpeg'});
  const OriginalFormData = window.FormData;
  const values = new OriginalFormData(form);
  values.set('image', file);
  const mock = jest.spyOn(window,'FormData').mockImplementation(() => values);
  fireEvent.submit(form);
  mock.mockRestore();
  await waitFor(() => expect(axios).toHaveBeenCalledWith(expect.objectContaining({
    url:'/api/admin/content', method:'post',
    data:expect.objectContaining({ kind:'part', sku:'P100', price:'100000', title:'Mâm xe', image:'cHJldmlldw==' }),
  })));
});

test('the articles page saves a draft and can publish directly from admin', async () => {
  open('admin','news');
  const status = await screen.findByLabelText(/Trạng thái bài viết/);
  expect(status).toHaveValue('draft');
  expect(screen.queryByLabelText(/Giá niêm yết/)).toBeNull();
  fireEvent.change(screen.getByLabelText('Tiêu đề'),{target:{value:'TPV Auto'}});
  fireEvent.change(screen.getByLabelText('Chuyên mục'),{target:{value:'Tin tức'}});
  fireEvent.change(screen.getByLabelText('Nội dung'),{target:{value:'Bài viết mới'}});
  fireEvent.change(status,{target:{value:'published'}});
  fireEvent.click(screen.getByText('Lưu bài viết'));
  await waitFor(() => expect(axios).toHaveBeenCalledWith(expect.objectContaining({
    data:expect.objectContaining({kind:'news',publicationState:'published',body:'Bài viết mới'}),
  })));
});

test('service editor requires a price and photo', async () => {
  open('manager','services');
  expect(await screen.findByLabelText(/Giá niêm yết/)).toBeRequired();
  expect(screen.getByLabelText(/Ảnh ·/)).toBeRequired();
  expect(screen.queryByLabelText(/Mã phụ tùng/)).toBeNull();
  expect(screen.queryByRole('link',{name:'Nhân viên'})).toBeNull();
});
