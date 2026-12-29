import { render, screen, fireEvent } from '@testing-library/react';
import axios from 'axios';
import Login from './components/LoginComponent';
import MyContext from './contexts/MyContext';

jest.mock('axios', () => ({ post: jest.fn() }));

test('failed admin sign in reports the error and allows a retry', async () => {
  axios.post.mockRejectedValue({ response: { data: { message: 'Invalid credentials' } } });
  render(<MyContext.Provider value={{ token: '' }}><Login /></MyContext.Provider>);
  fireEvent.change(screen.getByLabelText('Tên đăng nhập'), { target: { value: 'test' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
});
