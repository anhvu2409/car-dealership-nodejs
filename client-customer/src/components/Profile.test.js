import axios from 'axios';
import {useContext} from 'react';
import {render,screen,fireEvent} from '@testing-library/react';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import MyProvider from '../contexts/MyProvider';
import MyContext from '../contexts/MyContext';
import Profile from './ProfileComponent';
import {useData} from './Portal';
jest.mock('axios',()=>({get:jest.fn(()=>new Promise(()=>{}))}));
jest.mock('./Portal',()=>({useData:jest.fn(),useApi:()=>jest.fn(),useSite:()=>({activity:{}})}));
jest.mock('./Showroom',()=>({useShowroom:()=>({cars:[]})}));
function Home(){
 const {token,customer,mycart}=useContext(MyContext);
 return <p>{!token&&!customer&&!mycart.length?'Signed out home':'Still signed in'}</p>;
}
test.each(['ready','loading','error'])('sign out clears session and cart when profile is %s',state=>{
 axios.get.mockImplementation(()=>new Promise(()=>{}));
 localStorage.setItem('token','test-session');
 localStorage.setItem('tpv_auto:cart',JSON.stringify([{_id:'car',price:100,quantity:1}]));
 useData.mockImplementation(path=>path==='profile'?{data:state==='ready'?{username:'Test'}:undefined,error:state==='error'?'Request failed':undefined}:{} );
 render(<MyProvider><MemoryRouter initialEntries={['/profile']}><Routes><Route path="/profile" element={<Profile/>}/><Route path="/home" element={<Home/>}/></Routes></MemoryRouter></MyProvider>);
 fireEvent.click(screen.getByRole('button',{name:'Đăng xuất'}));
 expect(screen.getByText('Signed out home')).toBeInTheDocument();
 expect(localStorage.getItem('token')).toBeNull();
 expect(JSON.parse(localStorage.getItem('tpv_auto:cart'))).toEqual([]);
 localStorage.clear();
});
