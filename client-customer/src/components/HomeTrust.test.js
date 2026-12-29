import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CustomerReviews } from './HomeTrust';
import { useSite } from './Portal';
jest.mock('./Portal', () => ({ useSite: jest.fn() }));
jest.mock('./Showroom', () => ({ useShowroom: () => ({ cars: [] }), Icon: () => null }));
test('empty reviews show an invitation without a fabricated rating', () => {
  useSite.mockReturnValue({ reviews: [], reviewStats: { count: 0, average: null } });
  render(
    <MemoryRouter>
      <CustomerReviews />
    </MemoryRouter>,
  );
  expect(screen.getByText('Chiếc xe của bạn, câu chuyện của bạn.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Dừng/ })).toBeNull();
  expect(screen.queryByLabelText(/trên 5 sao/)).toBeNull();
});
test('review count uses full statistics and the reader can pause motion', () => {
  useSite.mockReturnValue({
    reviews: [
      { _id: '1', rating: 5, body: 'First review' },
      { _id: '2', rating: 4, body: 'Second review' },
    ],
    reviewStats: { count: 34, average: 4.5 },
  });
  const { container } = render(
    <MemoryRouter>
      <CustomerReviews />
    </MemoryRouter>,
  );
  expect(screen.getByText('34 đánh giá đã được duyệt')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Dừng để đọc/ }));
  expect(container.querySelector('.review-track')).toHaveStyle({ animationPlayState: 'paused' });
  expect(container.querySelector('.review-copy')).toHaveAttribute('aria-hidden', 'true');
  fireEvent.click(screen.getByRole('button', { name: /Tiếp tục/ }));
  expect(container.querySelector('.review-track')).toHaveStyle({ animationPlayState: 'running' });
});
