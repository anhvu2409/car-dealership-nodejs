import React, { useContext } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import axios from 'axios';
import MyProvider from './contexts/MyProvider';
import MyContext from './contexts/MyContext';

jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));

function CartControls() {
  const cart = useContext(MyContext);
  return <>
    <button onClick={() => cart.setToken('test-session')}>Login</button>
    <button onClick={() => cart.setToken('')}>Logout</button>
    <output>{cart.mycart.map(p => p.name + ' × ' + p.quantity).join(', ')}</output>
  </>;
}

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  axios.get.mockImplementation(async path => ({ data: path.endsWith('/profile') ? { _id: 'a' } :
    { items: [{ product: { _id: 'p', name: 'Coupe', price: 30 }, quantity: 2 }] } }));
  axios.post.mockResolvedValue({ data: {} });
});

test('signing in with an empty guest cart restores the saved cart without overwriting it', async () => {
  render(<MyProvider><CartControls /></MyProvider>);
  fireEvent.click(screen.getByText('Login'));
  expect(await screen.findByText('Coupe × 2')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Logout'));
  expect(screen.queryByText('Coupe × 2')).toBeNull();
  expect(axios.post).not.toHaveBeenCalled();
});

test('merges a guest quantity into a matching saved item once', async () => {
  localStorage.setItem('tpv_auto:cart', JSON.stringify([{ _id: 'p', price: 30, name: 'Coupe', quantity: 1 }]));
  render(<MyProvider><CartControls /></MyProvider>);
  fireEvent.click(screen.getByText('Login'));
  expect(await screen.findByText('Coupe × 3')).toBeInTheDocument();
  await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));
});

test('ignores carts from the previous store', () => {
  localStorage.setItem('cart', JSON.stringify([{ _id: 'legacy', name: 'Phone', price: 100, quantity: 1 }]));
  render(<MyProvider><CartControls /></MyProvider>);
  expect(screen.queryByText(/Phone/)).toBeNull();
});
