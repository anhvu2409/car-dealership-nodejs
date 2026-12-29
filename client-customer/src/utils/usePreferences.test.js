import {act, renderHook, waitFor} from '@testing-library/react';
import axios from 'axios';
import usePreferences from './usePreferences';

jest.mock('axios',()=>({get:jest.fn(),post:jest.fn(),patch:jest.fn()}));
const car = '000000000000000000000001';
beforeEach(()=>{localStorage.clear();jest.resetAllMocks();});

test('guest list is merged on sign in, kept private and not restored on logout',async()=>{
  const {result,rerender}=renderHook(token=>usePreferences(token),{initialProps:''});
  await act(async()=>result.current.toggleSave(car));
  expect(result.current.saved).toEqual([car]);
  axios.post.mockResolvedValue({data:{saved:[car],compare:[]}});
  rerender('account-a');
  await waitFor(()=>expect(axios.post).toHaveBeenCalledWith('/api/customer/preferences/merge',
    {saved:[car],compare:[]},expect.objectContaining({headers:{Authorization:'Bearer account-a'}})));
  await waitFor(()=>expect(result.current.saved).toEqual([car]));
  expect(JSON.parse(localStorage.getItem('tpv_auto:saved'))).toEqual([]);
  axios.patch.mockResolvedValue({data:{saved:[car],compare:[car]}});
  await act(async()=>result.current.toggleCompare(car));
  expect(result.current.compare).toEqual([car]);
  rerender('');
  expect(result.current.saved).toEqual([]);
  expect(result.current.compare).toEqual([]);
});

test('logout while loading a list cannot restore private data',async()=>{
  let finish;
  axios.get.mockReturnValue(new Promise(resolve=>{finish=resolve;}));
  const {result,rerender}=renderHook(token=>usePreferences(token),{initialProps:'account-b'});
  rerender('');
  await act(async()=>finish({data:{saved:[car],compare:[car]}}));
  expect(result.current.saved).toEqual([]);
  expect(result.current.compare).toEqual([]);
});

test('temporary network error keeps local lists available for retry',async()=>{
  localStorage.setItem('tpv_auto:saved', JSON.stringify([car]));
  axios.post.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({data:{saved:[car],compare:[]}});
  const {result}=renderHook(()=>usePreferences('account-c'));
  await waitFor(()=>expect(result.current.error).toBeTruthy());
  expect(JSON.parse(localStorage.getItem('tpv_auto:saved'))).toEqual([car]);
  act(()=>result.current.retry());
  await waitFor(()=>expect(result.current.saved).toEqual([car]));
});
