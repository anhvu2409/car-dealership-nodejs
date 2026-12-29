import { useState } from 'react';
import MyContext from '../contexts/MyContext';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import axios from 'axios';
import Assistant from './Assistant';
jest.mock('axios', () => Object.assign(jest.fn(), { get: jest.fn(), post: jest.fn() }));
jest.mock('./Showroom', () => ({
  Icon: () => null,
  useShowroom: () => ({ cars: [{ _id: 'abc', name: 'Mazda CX-5' }] }),
  bodyName: (s) => s,
  fuelName: (s) => s,
}));
beforeEach(() => {
  jest.resetAllMocks();
  axios.mockResolvedValue({ data: [] });
  axios.get.mockResolvedValue({ data: { mode: 'local' } });
});
function Session({ initial }) {
  const [token, setToken] = useState(initial);
  const location = useLocation();
  return (
    <MyContext.Provider value={{ token, setToken, setCustomer: jest.fn(), setUsername: jest.fn() }}>
      <output>{location.pathname + location.search}</output>
      <Assistant />
    </MyContext.Provider>
  );
}
function open(url = '/home', initial = '') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Session initial={initial} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý TPV Auto' }));
}
test('anonymous shopper can ask about a vehicle, clear the chat and reach sales', async () => {
  axios.post.mockResolvedValue({
    data: {
      answer: 'Kết quả từ kho',
      mode: 'local',
      cars: [{ name: 'Mazda CX-5', id: 'abc', price: 789000000 }],
    },
  });
  open('/product/abc');
  expect(await screen.findByText('Tra cứu nội bộ')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Gặp nhân viên' })).toBeInTheDocument();
  fireEvent.click(screen.getByText('Hỏi về Mazda CX-5'));
  expect(await screen.findByText('Kết quả từ kho')).toBeInTheDocument();
  expect(axios.post).toHaveBeenCalledWith(
    '/api/customer/assistant',
    { question: 'Thông tin và giá xe này', context: ['abc'], localOnly: true },
    expect.anything(),
  );
  expect(screen.getByText('Mazda CX-5').closest('a')).toHaveAttribute('href', '/product/abc');
  fireEvent.click(screen.getByRole('button', { name: 'Xóa trò chuyện' }));
  expect(screen.queryByText('Kết quả từ kho')).toBeNull();
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
});
test('network failure presents a retry without another automatic request', async () => {
  axios.post
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ data: { answer: 'Đã thử lại', mode: 'luna' } });
  open();
  fireEvent.click(screen.getByText('Xe 7 chỗ'));
  const retry = await screen.findByText('Thử lại');
  expect(axios.post).toHaveBeenCalledTimes(1);
  fireEvent.click(retry);
  await waitFor(() => expect(screen.getByText('Đã thử lại')).toBeInTheDocument());
  expect(screen.getByText('GPT-5.6 Luna')).toBeInTheDocument();
});

function click(name) {
  fireEvent.click(screen.getByRole('button', { name }));
}
function type(name, value) {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
}

const reply = { _id: 'r1', text: 'Xe vẫn còn tại đại lý', staff: 'agent', createdAt: '2026-12-28T12:00:00Z' };

test('signed-in shopper can chat with the dealer and switch back without sharing AI history or drafts', async () => {
  axios.post.mockResolvedValue({ data: { answer: 'Phản hồi của AI', mode: 'local' } });
  axios.mockResolvedValueOnce({ data: [reply] });
  open('/product/abc?paint=red', 'member');
  click('Xe 7 chỗ');
  await screen.findByText('Phản hồi của AI');
  type('Câu hỏi về xe hoặc TPV Auto', 'Nháp cho AI');
  click('Gặp nhân viên');
  expect(await screen.findByText(reply.text)).toBeInTheDocument();
  expect(screen.getByText('/product/abc?paint=red')).toBeInTheDocument();
  expect(screen.queryByText('Phản hồi của AI')).toBeNull();
  expect(screen.getByLabelText('Tin nhắn')).toHaveValue('');
  expect(axios).toHaveBeenCalledTimes(1);
  expect(axios).toHaveBeenCalledWith({
    url: '/api/customer/chat', method: 'get', headers: { Authorization: 'Bearer member' },
  });
  type('Tin nhắn', '  Cho mình xem xe  ');
  axios.mockRejectedValueOnce(new Error('offline'));
  click('Gửi tin nhắn');
  expect(await screen.findByRole('alert')).toHaveTextContent('Chưa thể kết nối');
  expect(screen.getByLabelText('Tin nhắn')).toHaveValue('  Cho mình xem xe  ');
  click('Thu gọn trợ lý');
  click('Mở chat nhân viên');
  expect(screen.getByLabelText('Tin nhắn')).toHaveValue('  Cho mình xem xe  ');
  axios.mockResolvedValueOnce({ data: {} }).mockResolvedValueOnce({
    data: [reply, { ...reply, _id: 'r2', staff: null, text: 'Cho mình xem xe' }],
  });
  click('Gửi tin nhắn');
  expect(await screen.findByText('Cho mình xem xe')).toBeInTheDocument();
  expect(axios).toHaveBeenCalledWith({
    url: '/api/customer/chat', method: 'post', data: { text: 'Cho mình xem xe' },
    headers: { Authorization: 'Bearer member' },
  });
  expect(screen.getByLabelText('Tin nhắn')).toHaveValue('');
  click('Quay lại TPV AI');
  expect(await screen.findByText('Phản hồi của AI')).toBeInTheDocument();
  expect(screen.getByLabelText('Câu hỏi về xe hoặc TPV Auto')).toHaveValue('Nháp cho AI');
  expect(axios.post).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(reply.text)).toBeNull();
});

test('guest signs in inside the widget and opens the authenticated thread on the same page', async () => {
  open('/product/abc');
  click('Gặp nhân viên');
  expect(axios).not.toHaveBeenCalled();
  type('Tên đăng nhập', 'buyer');
  type('Mật khẩu', 'test-password');
  axios.post.mockRejectedValueOnce({ response: { data: { message: 'Sai mật khẩu' } } });
  click('Đăng nhập');
  expect(await screen.findByRole('alert')).toHaveTextContent('Sai mật khẩu');
  expect(axios).not.toHaveBeenCalled();
  axios.post.mockResolvedValueOnce({ data: { success: true, customer: { username: 'buyer' }, token: 'signed-in' } });
  axios.mockResolvedValueOnce({ data: [reply] });
  click('Đăng nhập');
  expect(await screen.findByText(reply.text)).toBeInTheDocument();
  expect(screen.getByText('/product/abc')).toBeInTheDocument();
  expect(screen.queryByLabelText('Mật khẩu')).toBeNull();
  expect(axios.post).toHaveBeenCalledWith('/api/customer/login', {
    username: 'buyer', password: 'test-password',
  }, expect.anything());
  expect(axios).toHaveBeenCalledWith(expect.objectContaining({ headers: { Authorization: 'Bearer signed-in' } }));
});

test('dealer replies refresh while the thread is visible and polling pauses when minimized or using AI', async () => {
  jest.useFakeTimers();
  try {
    open('/home', 'member');
    await act(async () => click('Gặp nhân viên'));
    expect(axios).toHaveBeenCalledTimes(1);
    axios.mockResolvedValue({ data: [reply] });
    await act(async () => { jest.advanceTimersByTime(5000); });
    expect(screen.getByText(reply.text)).toBeInTheDocument();
    click('Thu gọn trợ lý');
    await act(async () => { jest.advanceTimersByTime(10000); });
    expect(axios).toHaveBeenCalledTimes(2);
    await act(async () => click('Mở chat nhân viên'));
    await act(async () => click('Quay lại TPV AI'));
    await act(async () => { jest.advanceTimersByTime(10000); });
    expect(axios).toHaveBeenCalledTimes(3);
  } finally {
    jest.useRealTimers();
  }
});

test('expired session hides private messages and offers sign-in without redirecting', async () => {
  axios.mockRejectedValueOnce({ response: { status: 401 } });
  open('/inventory', 'expired');
  click('Gặp nhân viên');
  expect(await screen.findByLabelText('Tên đăng nhập')).toBeInTheDocument();
  expect(screen.getByText('/inventory')).toBeInTheDocument();
  expect(screen.queryByLabelText('Tin nhắn')).toBeNull();
});

test('message links open the staff popup and preserve the current page and other query parameters', async () => {
  axios.mockResolvedValueOnce({ data: [reply] });
  render(
    <MemoryRouter initialEntries={['/product/abc?paint=red&chat=staff']}>
      <Session initial="member" />
    </MemoryRouter>,
  );
  expect(await screen.findByText(reply.text)).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Nhân viên TPV Auto' })).toBeInTheDocument();
  expect(screen.getByText('/product/abc?paint=red')).toBeInTheDocument();
  click('Thu gọn trợ lý');
  expect(screen.queryByRole('dialog')).toBeNull();
  await act(async () => click('Mở chat nhân viên'));
  expect(screen.getByRole('dialog', { name: 'Nhân viên TPV Auto' })).toBeInTheDocument();
});
