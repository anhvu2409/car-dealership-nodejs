import { tr } from './Display';
import Operations from './Operations';
import Inquiries from './Inquiries';
import { useContext } from 'react';
import MyContext from '../contexts/MyContext';
import Menu from './MenuComponent';
import Home from './HomeComponent';
import { Routes, Route, Navigate } from 'react-router-dom';
import Category from './CategoryComponent';
import Product from './ProductComponent';
import Order from './OrderComponent';
import Customer from './CustomerComponent';
import './workspace.css';

import { useOps } from './OpsUI';
function Workspace() {
  const { data, status, reload } = useOps('token');
  const { setToken } = useContext(MyContext);
  if (!data)
    return (
      <div className="container my-5">
        {status}
        <button className="btn btn-light" onClick={reload}>
          ↻ {tr('Tải lại', 'Retry')}
        </button>
        <button className="btn btn-light" onClick={() => setToken('')}>
          {tr('Đăng xuất', 'Sign out')}
        </button>
      </div>
    );
  const { role } = data;
  return (
    <div className="body-admin">
      <Menu role={role} />
      <Routes>
        {role === 'moderator' ? (
          <>
            <Route path="/admin/ops/posts" element={<Operations role={role} />} />
            <Route path="*" element={<Navigate replace to="/admin/ops/posts" />} />
          </>
        ) : (
          <>
            <Route path="/admin/ops/:section" element={<Operations role={role} />} />
            <Route path="/admin" element={<Navigate replace to="/admin/home" />} />
            <Route path="/admin/home" element={<Home />} />
            <Route path="/admin/category" element={<Category />} />
            <Route path="/admin/product" element={<Product />} />
            <Route path="/admin/inquiries" element={<Inquiries />} />
            <Route path="/admin/order" element={<Order />} />
            <Route path="/admin/customer" element={<Customer />} />
          </>
        )}
      </Routes>
    </div>
  );
}
export default function Main() {
  const { token } = useContext(MyContext);
  return token ? <Workspace /> : null;
}
