import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import axios from 'axios';
import MyContext from '../contexts/MyContext';
import {Reset} from './Portal';
import {Slots} from './VehicleExtras';
jest.mock('axios',()=>jest.fn());

test('password recovery requires the OTP after requesting a message',async()=>{
  axios.mockResolvedValue({data:{message:'OK'}});
  render(<MemoryRouter><MyContext.Provider value={{token:''}}><Reset/></MyContext.Provider></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Email đã đăng ký'),{target:{value:'demo@example.invalid'}});
  fireEvent.click(screen.getByText('Gửi mã xác nhận'));
  fireEvent.change(await screen.findByLabelText('Mã xác nhận'),{target:{value:'123456'}});
  fireEvent.change(screen.getByLabelText('Mật khẩu mới'),{target:{value:'exampleOnly'}});
  fireEvent.click(screen.getByText('Đổi mật khẩu'));
  await waitFor(()=>expect(axios).toHaveBeenCalledWith(expect.objectContaining({
    url:'/api/customer/reset',method:'post',data:{code:'123456',email:'demo@example.invalid',password:'exampleOnly'}
  })));
});
test('date selection loads available slots and branch from the backend',async()=>{
  axios.mockResolvedValue({data:{branches:['TPV'],branch:'TPV',slots:['14:00']}});
  render(<MyContext.Provider value={{token:''}}><Slots today="2026-01-01"/></MyContext.Provider>);
  fireEvent.change(screen.getByLabelText(/Ngày muốn lái thử/),{target:{value:'2030-01-01'}});
  expect(await screen.findByText('14:00')).toBeInTheDocument();
  expect(screen.getByLabelText('Chi nhánh')).toHaveValue('TPV');
});
