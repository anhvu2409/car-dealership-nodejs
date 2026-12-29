import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import Market from './Market';
import Inquiry from './Inquiry';
import MyContext from '../contexts/MyContext';
import { useShowroom } from './Showroom';
jest.mock('axios', () => Object.assign(jest.fn(), { post: jest.fn() }));
jest.mock('./Showroom', () => ({
  useShowroom: jest.fn(),
  Results: ({ children }) => children,
  Icon: () => null,
}));
jest.mock('./VehicleExtras', () => ({ Slots: () => null, Valuation: () => null }));
const car = { _id: 'cx5', name: 'CX-5', price: 500000000 };
function mount(path, signedIn, child = <Market />) {
  useShowroom.mockReturnValue({ signedIn, cars: [car] });
  render(
    <MyContext.Provider value={{ token: signedIn ? 'session' : '' }}>
      <MemoryRouter initialEntries={[path]}>{child}</MemoryRouter>
    </MyContext.Provider>,
  );
}
beforeEach(() => {
  jest.clearAllMocks();
  axios.mockResolvedValue({ data: [] });
});
test('guest contacts dealer for selected vehicle with no login header', async () => {
  const scroll = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  axios.post.mockResolvedValue({ data: { reference: '123456789' } });
  mount('/buy?car=cx5', false, <Inquiry type="buy" />);
  fireEvent.change(screen.getByLabelText(/Họ và tên/), { target: { value: 'Test User' } });
  fireEvent.change(screen.getByLabelText(/Số điện thoại/), { target: { value: '0900111222' } });
  fireEvent.click(screen.getByRole('button', { name: /Nhờ đại lý/ }));
  expect(await screen.findByText('12345678')).toBeInTheDocument();
  expect(axios.post).toHaveBeenCalledWith(
    '/api/customer/inquiries',
    expect.objectContaining({ type: 'buy', targetId: 'cx5' }),
    {},
  );
  scroll.mockRestore();
});
test('buyers can call publicly while the new listing form requires sign-in', async () => {
  axios.mockResolvedValue({ data: [{ _id: 'one', title: 'Vios', phone: '0900123456', price: 400000000 }] });
  mount('/market', false);
  expect(await screen.findByRole('link', { name: /Gọi/ })).toHaveAttribute('href', 'tel:0900123456');
  fireEvent.click(screen.getByRole('link', { name: 'Đăng bán xe' }));
  expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login');
  expect(screen.queryByRole('button', { name: 'Gửi duyệt' })).toBeNull();
});
test('seller sees the fee and accepts it before submitting a listing', async () => {
  const scroll = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const { default: money } = require('../utils/money');
  mount('/market?post=1', true);
  const form = screen.getByRole('button', { name: 'Gửi duyệt' }).closest('form');
  const values = {
    title: 'Test',
    price: 500000000,
    year: 2020,
    location: 'Hà Nội',
    km: 0,
    phone: '0900111222',
    body: 'Sample',
  };
  for (const [field, value] of Object.entries(values))
    fireEvent.change(form.elements[field], { target: { value: String(value) } });
  expect(form.checkValidity()).toBe(false);
  expect(form.textContent).toContain(money(10000000));
  expect(form.textContent).toContain(money(490000000));
  fireEvent.click(screen.getByRole('checkbox'));
  expect(form.checkValidity()).toBe(true);
  fireEvent.submit(form);
  await waitFor(() =>
    expect(axios).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'post',
        data: expect.objectContaining({ kind: 'listing', acceptFee: true }),
        headers: { Authorization: 'Bearer session' },
      }),
    ),
  );
  expect(await screen.findByText(/Tin đã gửi/)).toBeInTheDocument();
  scroll.mockRestore();
});
