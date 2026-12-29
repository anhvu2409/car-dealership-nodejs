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
  expect(await screen.findByRole('heading', { name: 'Lịch lái thử' })).toBeInTheDocument();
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
