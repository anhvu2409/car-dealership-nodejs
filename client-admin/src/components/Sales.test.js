import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Operations from './Operations';
import Products from './ProductComponent';
import MyContext from '../contexts/MyContext';
import axios from 'axios';
jest.mock('axios', () => Object.assign(jest.fn(), { get: jest.fn(), put: jest.fn() }));
test('a manager confirms the fee for a specific sale price only after verifying receipt', async () => {
  const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  axios.mockImplementation(async ({ url }) => ({
    data: url.includes('summary')
      ? { role: 'manager' }
      : url.includes('status=reported')
        ? [
            {
              _id: 'x',
              kind: 'listing',
              title: 'Vios',
              price: 500000000,
              salePrice: 400000000,
              feeAmount: 8000000,
              sellerNet: 392000000,
            },
          ]
        : [],
  }));
  render(
    <MyContext.Provider value={{ token: 'session' }}>
      <MemoryRouter initialEntries={['/admin/ops/posts']}>
        <Routes>
          <Route path="/admin/ops/:section" element={<Operations role="manager" />} />
        </Routes>
      </MemoryRouter>
    </MyContext.Provider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Chờ thu phí' }));
  const button = await screen.findByRole('button', { name: 'Xác nhận đã thu phí' });
  fireEvent.click(button);
  expect(axios).not.toHaveBeenCalledWith(expect.objectContaining({ method: 'patch' }));
  fireEvent.click(button);
  await waitFor(() =>
    expect(axios).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/admin/posts/x',
        method: 'patch',
        data: { status: 'sold', feeReceived: true, salePrice: 400000000 },
      }),
    ),
  );
  confirm.mockRestore();
});
test('removing a car promotion submits the original price and zero percent', async () => {
  const alert = jest.spyOn(window, 'alert').mockImplementation(() => {});
  const category = { _id: 'cat', name: 'Sedan' };
  axios.get.mockImplementation(async (url) => ({
    data: url.includes('/categories')
      ? [category]
      : {
          products: [
            {
              _id: 'one',
              image: 'abc',
              name: 'Example',
              category,
              price: 450000000,
              listPrice: 500000000,
              discountPercent: 10,
            },
          ],
          curPage: 1,
          noPages: 1,
        },
  }));
  axios.put.mockResolvedValue({ data: { success: true } });
  render(
    <MyContext.Provider value={{ token: 'session' }}>
      <Products />
    </MyContext.Provider>,
  );
  fireEvent.click(await screen.findByText('Example'));
  const input = screen.getByLabelText(/Giảm giá riêng/);
  expect(input).toHaveValue(10);
  fireEvent.change(input, { target: { value: '0' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cập nhật' }));
  await waitFor(() =>
    expect(axios.put).toHaveBeenCalledWith(
      '/api/admin/products/one',
      expect.objectContaining({ price: 500000000, discountPercent: 0 }),
      expect.anything(),
    ),
  );
  alert.mockRestore();
});
