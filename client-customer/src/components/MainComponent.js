import { tr } from './Display';
import Assistant from './Assistant';
import { Portal, Chat, Reset } from './Portal';
import Market from './Market';
import MyInquiries from './MyInquiries';
import React, { Component } from 'react';
import MyContext from '../contexts/MyContext';
import Menu from './MenuComponent';
import Workshop from './Workshop';
import Home from './HomeComponent';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import Showroom from './Showroom';
import Inquiry from './Inquiry';
import Compare from './Compare';
import Product from './ProductComponent';
import ProductDetail from './ProductDetailComponent';
import Register from './RegisterComponent';
import Login from './LoginComponent';
import Activate from './ActivateComponent';
import Cart from './CartComponent';
import Checkout from './CheckoutComponent';
import Profile from './ProfileComponent';
import Orders from './OrderComponent';
import Footer from './FooterComponent';

class Main extends Component {
  static contextType = MyContext; // using this.context to access global state
  render() {
    return (
      <div className="body-customer">
        <Showroom>
          <Portal>
            <Menu />
            <Routes>
              <Route path="/forgot" element={<Reset />} />
              <Route path="/market" element={<Market />} />
              <Route path="/parts/:id?" element={<Workshop kind="part" />} />
              <Route path="/services/:id?" element={<Workshop kind="service" />} />
              <Route path="/news/:id?" element={<Workshop kind="news" />} />
              <Route
                path="/chat"
                element={
                  this.context.token ? (
                    <Chat />
                  ) : (
                    <Navigate replace to="/login" state={{ returnTo: '/chat' }} />
                  )
                }
              />
              <Route path="/" element={<Navigate replace to="/home" />} />
              <Route path="/inventory" element={<Product />} />
              <Route path="/saved" element={<Product onlySaved />} />
              <Route path="/compare" element={<Compare />} />
              {['buy', 'sell', 'drive', 'exchange', 'consult'].map((type) => (
                <Route key={type} path={'/' + type} element={<Inquiry key={type} type={type} />} />
              ))}
              <Route path="/home" element={<Home />} />
              <Route path="/product/category/:cid" element={<Product />} />
              <Route path="/product/search/:keyword" element={<Product />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/activate" element={<Activate />} />
              <Route
                path="/profile"
                element={
                  this.context.token ? (
                    <Profile />
                  ) : (
                    <Navigate replace to="/login" state={{ returnTo: '/profile' }} />
                  )
                }
              />
              <Route path="/cart" element={<Cart />} />
              <Route
                path="/checkout"
                element={
                  this.context.token ? (
                    <Checkout />
                  ) : (
                    <Navigate replace to="/login" state={{ returnTo: '/checkout' }} />
                  )
                }
              />
              <Route
                path="/requests"
                element={
                  this.context.token ? (
                    <MyInquiries />
                  ) : (
                    <Navigate replace to="/login" state={{ returnTo: '/requests' }} />
                  )
                }
              />
              <Route
                path="/orders"
                element={
                  this.context.token ? (
                    <Orders />
                  ) : (
                    <Navigate replace to="/login" state={{ returnTo: '/orders' }} />
                  )
                }
              />
              <Route
                path="*"
                element={
                  <main className="container py-5">
                    <h1>{tr('Không tìm thấy trang', 'Page not found')}</h1>
                    <Link to="/inventory">{tr('Xem kho xe', 'Browse inventory')}</Link>
                  </main>
                }
              />
            </Routes>
            <Footer />
            <Assistant />
          </Portal>
        </Showroom>
      </div>
    );
  }
}

export default Main;
