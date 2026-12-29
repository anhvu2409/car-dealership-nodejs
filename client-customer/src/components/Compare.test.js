import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Compare, { winning } from './Compare';
import Display from './Display';
import { Paints, preferred, PriceHistory, VehicleInfo } from './VehicleInfo';
import { useData } from './Portal';
jest.mock('./Portal', () => ({ useData: jest.fn() }));
jest.mock('./Showroom', () => ({
  useShowroom: () => ({
    compare: [],
    cars: [
      { _id: 'one', name: 'A', price: 900000000, seats: 5, reference: { power: 220 } },
      { _id: 'two', name: 'B', price: 700000000, seats: 5, power: 180 },
    ],
  }),
  Results: ({ children }) => children,
  bodyName: (v) => v,
  fuelName: (v) => v,
}));
test('ranking ignores ties and incomplete data and handles zero mileage', () => {
  expect(winning([1, 1], 'min')).toBeNull();
  expect(winning([4, null], 'max')).toBeNull();
  expect(winning([0, 800], 'min')).toBe(0);
  expect(winning([1, 3, 3], 'max')).toBe(3);
});
test('quick comparison highlights winners, drops duplicates and filters equal rows', () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/compare?ids=one,two,one']}>
      <Compare />
    </MemoryRouter>,
  );
  expect(container.querySelectorAll('td.metric-best')).toHaveLength(2);
  expect(screen.getByText(/220 hp/)).toHaveClass('metric-best');
  expect(screen.getByText('Số chỗ')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.queryByText('Số chỗ')).toBeNull();
  fireEvent.click(screen.getByLabelText('Bỏ B'));
  expect(container.querySelectorAll('td.metric-best')).toHaveLength(0);
});
test('a color is scoped to a car and only a matching photo gets selected', () => {
  const change = jest.fn(),
    car = {
      _id: 'test',
      paints: [
        { name: 'Blue', hex: '#123456', photo: 'a' },
        { name: 'Red', hex: '#ff0000' },
      ],
    };
  render(<Paints car={car} change={change} />);
  fireEvent.click(screen.getByLabelText('Blue'));
  expect(preferred(car)).toBe('Blue');
  expect(change).toHaveBeenLastCalledWith('a');
  expect(preferred({ ...car, _id: 'another' })).toBe('');
  fireEvent.click(screen.getByLabelText('Red'));
  expect(change.mock.calls[1][0]).toBeFalsy();
  fireEvent.click(screen.getByLabelText('Red'));
  expect(preferred(car)).toBe('');
});
test('dealer description and specifications override reference values', () => {
  render(
    <MemoryRouter>
      <VehicleInfo
        car={{
          name: 'Demo',
          power: 137,
          description: 'Dealer notes',
          reference: { vi: 'Generic', power: 125, source: 'https://example.com' },
        }}
      />
    </MemoryRouter>,
  );
  expect(screen.getByText('Dealer notes')).toBeInTheDocument();
  expect(screen.getByText('137 hp')).toBeInTheDocument();
  expect(screen.queryByText(/125 hp/)).toBeNull();
});
test('a single price is not presented as a past trend', () => {
  useData.mockReturnValue({ data: [{ price: 300000000 }] });
  const { rerender } = render(<PriceHistory id="one" />);
  expect(screen.getByText(/mốc giá đầu tiên/)).toBeInTheDocument();
  useData.mockReturnValue({ data: [{ price: 300000000 }, { price: 230000000 }] });
  rerender(<PriceHistory id="one" />);
  expect(screen.getByRole('img')).toBeInTheDocument();
});
test('theme choice is applied immediately and saved', () => {
  render(<Display />);
  fireEvent.click(screen.getByLabelText('Chế độ tối'));
  expect(document.documentElement.dataset.bsTheme).toBe('dark');
  expect(localStorage.getItem('tpv.theme')).toBe('dark');
  fireEvent.click(screen.getByLabelText('Chế độ sáng'));
  expect(document.documentElement.dataset.bsTheme).toBe('light');
});
