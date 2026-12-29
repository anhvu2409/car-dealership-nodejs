import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import Assistant from './Assistant';
jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('./Showroom', () => ({
  Icon: () => null,
  useShowroom: () => ({ cars: [{ _id: 'abc', name: 'Mazda CX-5' }] }),
  bodyName: (s) => s,
  fuelName: (s) => s,
}));
beforeEach(() => {
  jest.clearAllMocks();
  axios.get.mockResolvedValue({ data: { mode: 'local' } });
});
function open(url = '/home') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Assistant />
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
  expect(screen.getByText(/Gặp nhân viên/)).toHaveAttribute('href', '/chat');
  fireEvent.click(screen.getByText('Hỏi về Mazda CX-5'));
  expect(await screen.findByText('Kết quả từ kho')).toBeInTheDocument();
  expect(axios.post).toHaveBeenCalledWith(
    '/api/customer/assistant',
    { question: 'Thông tin và giá xe này', context: ['abc'], localOnly:true },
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
