import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import Workshop from './Workshop';

jest.mock('axios', () => jest.fn());

const part = { _id: 'a1', kind: 'part', title: 'Lọc gió', topic: 'Bảo dưỡng', topicEn: 'Maintenance', sku: 'F20', price: 120000 };
const service = { _id: 'b2', kind: 'service', title: 'Kiểm tra xe', topic: 'Sửa chữa' };
const article = { _id: 'c3', kind: 'news', title: 'Chọn ô tô', body: 'Nội dung đầy đủ' };

function open(path) {
  axios.mockImplementation(async ({ url }) => {
    const entry = {
      'library/part': [part, { ...part, _id: 'a2', title: 'Camera', topic: 'Điện tử', sku:'X10' }],
      'library/part/a1': part,
      'library/service/b2': service,
      'library/news/c3': article,
      inquiries: { reference: 'abcdef1234' },
    }[url.replace('/api/customer/', '')];
    return { data: url.includes('slots?') ? { branches:['TPV'], branch:'TPV', slots:['09:00'] } : entry };
  });
  render(
    <MyContext.Provider value={{token:''}}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/parts/:id?" element={<Workshop kind="part" />} />
          <Route path="/services/:id?" element={<Workshop kind="service" />} />
          <Route path="/news/:id?" element={<Workshop kind="news" />} />
        </Routes>
      </MemoryRouter>
    </MyContext.Provider>
  );
}
const fill = (el, value) => fireEvent.change(el, {target:{value}});
function contact() {
  fill(screen.getByLabelText(/Họ tên/), 'Lan');
  fill(screen.getByLabelText(/Số điện thoại/), '0900000123');
  fill(screen.getByLabelText(/Dòng xe/), 'City 2022');
}

test('search without accents and request a quote as a guest', async () => {
  open('/parts');
  await screen.findByText('Camera');
  fill(screen.getByRole('searchbox'), 'loc gio');
  expect(screen.queryByText('Camera')).toBeNull();
  fireEvent.click(screen.getByText('Lọc gió'));
  await screen.findByLabelText(/Số lượng/);
  contact();
  fill(screen.getByLabelText(/Số lượng/), '3');
  fireEvent.click(screen.getByText('Gửi yêu cầu'));
  expect(await screen.findByText(/ABCDEF12/)).toBeInTheDocument();
  expect(axios).toHaveBeenCalledWith(expect.objectContaining({
    url:'/api/customer/inquiries', headers:{}, method:'post',
    data:expect.objectContaining({type:'part', targetId:'a1', quantity:3, vehicle:'City 2022'}),
  }));
});

test('links filtered in English still match the Vietnamese category', async () => {
  open('/parts?topic=Maintenance');
  expect(await screen.findByText('Lọc gió')).toBeInTheDocument();
  expect(screen.queryByText('Camera')).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'Tất cả'}));
  expect(screen.getByText('Camera')).toBeInTheDocument();
});

test('workshop uses the service calendar and sends the chosen slot', async () => {
  open('/services/b2');
  const date = await screen.findByLabelText(/Ngày đến xưởng/);
  contact();
  fill(date, '2099-01-02');
  await screen.findByText('09:00');
  expect(axios).toHaveBeenCalledWith(expect.objectContaining({url:expect.stringContaining('type=service')}));
  fill(screen.getByLabelText(/Giờ hẹn/), '09:00');
  fireEvent.click(screen.getByText('Gửi yêu cầu'));
  expect(await screen.findByText(/ABCDEF12/)).toBeInTheDocument();
  expect(axios).toHaveBeenCalledWith(expect.objectContaining({
    data:expect.objectContaining({type:'service', targetId:'b2', branch:'TPV', slot:'09:00'}),
  }));
});

test('article detail displays the body without a request form', async () => {
  open('/news/c3');
  expect(await screen.findByText(article.body)).toBeInTheDocument();
  expect(screen.queryByText('Gửi yêu cầu')).toBeNull();
});
