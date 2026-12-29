import Menu from './MenuComponent';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import Home from './HomeComponent';
jest.mock('axios', () => jest.fn());
test('Dashboard shows inventory and reloads when reporting period changes', async () => {
  axios.mockImplementation(async () => ({
    data: {
      role: 'admin',
      brands: [{ _id: 'Mazda', count: 1 }],
      stock: 1,
      customers: 2,
      leads: 0,
      revenue: 0,
      orders: 0,
      queue: 0,
      pending: 0,
      daily: [{ date: '2026-01-01', orders: 0, revenue: 0 }],
      breakdown: { Pending: 0 },
      upcoming: [],
    },
  }));
  render(
    <MyContext.Provider value={{ token: 'session' }}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </MyContext.Provider>,
  );
  expect(await screen.findByText('Mazda')).toBeInTheDocument();
  expect(screen.getByText('Cơ cấu kho xe')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Khoảng thời gian'), { target: { value: '7' } });
  await waitFor(() =>
    expect(axios).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/admin/summary?days=7' })),
  );
});

test.each(['sales', 'manager', 'admin'])(
  'the sidebar respects the %s role and closes on Escape',
  async (role) => {
    axios.mockResolvedValue({ data: { role } });
    const scroll = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    try {
      render(
        <MyContext.Provider value={{ token: 'session', username: 'demo' }}>
          <MemoryRouter initialEntries={['/admin/home']}>
            <Menu role={role} />
          </MemoryRouter>
        </MyContext.Provider>,
      );
      const toggle = screen.getByRole('button', { name: 'Menu quản trị' });
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      fireEvent.keyDown(toggle, { key: 'Escape' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await screen.findByText({ sales: 'Tư vấn viên', manager: 'Quản lý', admin: 'Quản trị viên' }[role], {
        selector: 'small',
      });
      expect(!!screen.queryByRole('link', { name: 'Nhân viên' })).toBe(role === 'admin');
      expect(!!screen.queryByRole('link', { name: 'Hồ sơ xe và VIN' })).toBe(role !== 'sales');
    } finally {
      scroll.mockRestore();
    }
  },
);
