import { tr as bi } from '../components/Display';
import React, { Component } from 'react';
import axios from 'axios';
import MyContext from './MyContext';

function readCart() {
  try {
    const items = JSON.parse(localStorage.getItem('tpv_auto:cart'));
    return Array.isArray(items)
      ? items.filter((item) => item?._id && Number.isFinite(item.price) && item.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  const summary = cart.map(({ _id, name, price, quantity }) => ({ _id, name, price, quantity }));
  try {
    localStorage.setItem('tpv_auto:cart', JSON.stringify(summary));
  } catch {
    /* Storage can be disabled. The current cart stays in memory. */
  }
}

function addItems(cart, additions) {
  const items = new Map(cart.map((item) => [String(item._id), item]));
  for (const item of additions) {
    const id = String(item._id);
    const quantity = Math.min(99, Number(items.get(id)?.quantity || 0) + Number(item.quantity));
    items.set(id, { ...item, quantity });
  }
  return Array.from(items.values());
}

export default class MyProvider extends Component {
  writes = Promise.resolve();
  version = 0;
  loadingCart = Boolean(localStorage.getItem('token'));
  mergePending = false;
  state = {
    token: localStorage.getItem('token') || '',
    username: '',
    customer: null,
    mycart: readCart(),
    cartBusy: this.loadingCart,
  };

  componentDidMount() {
    if (this.state.token) this.loadAccount(false);
  }

  componentWillUnmount() {
    this.version++;
  }

  setToken = (token) => {
    this.version++;
    this.loadingCart = Boolean(token);
    this.mergePending = Boolean(token);
    if (token) {
      localStorage.setItem('token', token);
      this.setState({ token, cartBusy: true, cartError: '' }, () => this.loadAccount(true));
    } else {
      localStorage.removeItem('token');
      saveCart([]);
      this.setState({ token: '', username: '', customer: null, mycart: [], cartBusy: false, cartError: '' });
    }
  };

  loadAccount = async (mergeGuest) => {
    const version = ++this.version;
    const { token } = this.state;
    const config = { headers: { Authorization: 'Bearer ' + token } };
    axios
      .get('/api/customer/profile', config)
      .then(({ data }) => {
        if (version === this.version && data?._id) this.setState({ customer: data, username: data.username });
      })
      .catch(() => {});
    try {
      const { data } = await axios.get('/api/customer/cart', config);
      if (version !== this.version) return;
      if (!Array.isArray(data?.items)) throw new Error('Invalid cart');
      const remote = data.items
        .filter((item) => item.product?._id)
        .map((item) => ({ ...item.product, quantity: item.quantity }));
      const guest = mergeGuest ? this.state.mycart : [];
      const mycart = guest.length ? addItems(remote, guest) : remote;
      this.loadingCart = false;
      this.mergePending = false;
      this.setState({ mycart, cartBusy: false, cartError: '' });
      saveCart(mycart);
      if (guest.length) this.sync(mycart, token);
    } catch (err) {
      if (version !== this.version) return;
      if (err.response?.status === 401) this.setToken('');
      else this.setState({ cartError: bi('Không tải được giỏ hàng.', 'Could not load cart.') });
    }
  };

  sync = (items, token) => {
    this.writes = this.writes
      .then(async () => {
        if (this.state.token !== token) return;
        const summary = items.map(({ _id, name, price, quantity }) => ({ _id, name, price, quantity }));
        await axios.post(
          '/api/customer/cart/sync',
          { items: summary },
          { headers: { Authorization: 'Bearer ' + token } },
        );
      })
      .catch(() => {
        if (this.state.token === token)
          this.setState({
            cartError: bi(
              'Giỏ hàng đã lưu trên thiết bị nhưng chưa đồng bộ được.',
              'Cart saved locally. Sync failed.',
            ),
          });
      });
  };

  changeCart = (update) => {
    if (this.loadingCart) return;
    this.setState(
      (prev) => ({ mycart: update(prev.mycart), cartError: '' }),
      () => {
        const { mycart, token } = this.state;
        saveCart(mycart);
        if (token) this.sync(mycart, token);
      },
    );
  };

  setUsername = (username) => this.setState({ username });
  setCustomer = (customer) => this.setState({ customer });
  addToCart = (product, quantity) => this.changeCart((cart) => addItems(cart, [{ ...product, quantity }]));
  removeFromCart = (id) => this.changeCart((cart) => cart.filter((item) => item._id !== id));
  clearCart = () => this.changeCart(() => []);
  updateCartQuantity = (id, quantity) =>
    this.changeCart((cart) => cart.map((item) => (item._id === id ? { ...item, quantity } : item)));

  render() {
    const value = {
      ...this.state,
      retryCart: () => this.loadAccount(this.mergePending),
      setToken: this.setToken,
      setCustomer: this.setCustomer,
      setUsername: this.setUsername,
      addToCart: this.addToCart,
      removeFromCart: this.removeFromCart,
      clearCart: this.clearCart,
      updateCartQuantity: this.updateCartQuantity,
    };
    return <MyContext.Provider value={value}>{this.props.children}</MyContext.Provider>;
  }
}
