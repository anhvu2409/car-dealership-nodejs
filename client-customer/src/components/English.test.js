import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
jest.mock('./Portal', () => ({ useData: () => ({ data: [] }) }));
jest.mock('./Showroom', () => ({ bodyName: (v) => v, fuelName: (v) => v }));
test('English persists across page loads and uses English vehicle descriptions', () => {
  localStorage.setItem('tpv.language', 'en');
  localStorage.setItem('tpv.theme', 'dark');
  const { VehicleInfo } = require('./VehicleInfo');
  const Display = require('./Display').default;
  render(
    <MemoryRouter>
      <Display />
      <VehicleInfo
        car={{ _id: 'id', name: 'Model', description: 'Tiếng Việt', descriptionEn: 'English copy' }}
      />
    </MemoryRouter>,
  );
  expect(document.documentElement.lang).toBe('en');
  expect(screen.getByLabelText('Light mode')).toBeInTheDocument();
  expect(screen.getByText('Technical specifications')).toBeInTheDocument();
  expect(screen.getByText('English copy')).toBeInTheDocument();
  expect(screen.getByText(/Confirm trim with dealer/)).toHaveAttribute('href', '/consult?car=id&topic=specs');
  localStorage.clear();
});
