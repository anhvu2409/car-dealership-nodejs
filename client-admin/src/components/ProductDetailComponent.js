import money from '../utils/money';
import { tr } from './Display';
import productImage from '../utils/productImage';
import axios from 'axios';
import React, { Component } from 'react';
import MyContext from '../contexts/MyContext';

class ProductDetail extends Component {
  static contextType = MyContext; //Using this.context to access global state
  constructor(props) {
    super(props);
    this.state = {
      categories: [],
      txtID: '',
      txtName: '',
      txtPrice: 0,
      discountPercent: 0,
      brand: '',
      seats: '',
      fuel: '',
      sample: false,
      cmbCategory: '',
      imgProduct: '',
    };
  }
  render() {
    const cates = this.state.categories.map((cate) => (
      <option key={cate._id} value={cate._id}>
        {cate.name}
      </option>
    ));
    return (
      <div className="float-right">
        <h2 className="text-center text-primary mb-4">{tr('Thông tin xe', 'Vehicle details')}</h2>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="mb-3">
            <label className="form-label">ID</label>
            <input type="text" className="form-control" value={this.state.txtID} readOnly />
          </div>
          <div className="mb-3">
            <label className="form-label">{tr('Tên', 'Name')}</label>
            <input
              type="text"
              className="form-control"
              value={this.state.txtName}
              onChange={(e) => this.setState({ txtName: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label">{tr('Giá gốc (₫)', 'List price (VND)')}</label>
            <input
              type="number"
              className="form-control"
              value={this.state.txtPrice}
              onChange={(e) => this.setState({ txtPrice: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="discount">
              {tr('Giảm giá riêng cho xe (%)', 'Vehicle discount (%)')}
            </label>
            <input
              type="number"
              className="form-control"
              min="0"
              max="99"
              step="1"
              id="discount"
              value={this.state.discountPercent}
              onChange={(e) => this.setState({ discountPercent: e.target.value })}
            />
            <small>{tr('Nhập 0 để bỏ giảm giá.', 'Enter 0 to remove the discount.')}</small>
            <p className="fw-bold mt-2">
              {tr('Giá bán', 'Sale price')} ·{' '}
              {money(
                Math.round((Number(this.state.txtPrice) * (100 - Number(this.state.discountPercent))) / 100),
              )}
            </p>
            <label className="form-label" htmlFor="brand">
              {tr('Hãng xe', 'Brands')}
            </label>
            <input
              className="form-control"
              id="brand"
              maxLength={60}
              value={this.state.brand}
              onChange={(e) => this.setState({ brand: e.target.value })}
            />
            <label className="form-label" htmlFor="fuel">
              {tr('Nhiên liệu', 'Fuel')}
            </label>
            <input
              className="form-control"
              id="fuel"
              maxLength={40}
              value={this.state.fuel}
              onChange={(e) => this.setState({ fuel: e.target.value })}
            />
            <label className="form-label" htmlFor="seats">
              {tr('Số chỗ', 'Seats')}
            </label>
            <input
              className="form-control"
              id="seats"
              type="number"
              min="1"
              max="99"
              value={this.state.seats}
              onChange={(e) => this.setState({ seats: e.target.value })}
            />
            <label className="mt-2">
              <input
                type="checkbox"
                checked={this.state.sample}
                onChange={(e) => this.setState({ sample: e.target.checked })}
              />{' '}
              {tr('Xe mẫu, giá tham khảo', 'Demo car, estimated price')}
            </label>
          </div>
          <div className="mb-3">
            <label className="form-label">{tr('Kiểu dáng', 'Body style')}</label>
            <select
              className="form-select"
              value={this.state.cmbCategory}
              onChange={(e) => this.setState({ cmbCategory: e.target.value })}
            >
              {cates}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label">{tr('Ảnh', 'Image')}</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="form-control"
              onChange={(e) => this.previewImage(e)}
            />
          </div>
          <div className="mb-3">
            <button type="button" className="btn btn-success me-2" onClick={(e) => this.btnAddClick(e)}>
              {tr('Thêm xe', 'Add vehicle')}
            </button>
            <button type="button" className="btn btn-warning me-2" onClick={(e) => this.btnUpdateClick(e)}>
              {tr('Cập nhật', 'Update')}
            </button>
            <button type="button" className="btn btn-danger" onClick={(e) => this.btnDeleteClick(e)}>
              {tr('Xóa', 'Remove')}
            </button>
          </div>
          <div className="mb-3">
            {this.state.imgProduct && (
              <img
                src={this.state.imgProduct}
                className="img-thumbnail"
                width="300px"
                height="300px"
                alt={tr('Xem trước', 'Preview')}
              />
            )}
          </div>
        </form>
      </div>
    );
  }

  componentDidMount() {
    this.apiGetCategories();
  }

  componentDidUpdate(prevProps) {
    if (!this.props.item && prevProps.item) {
      this.setState({
        txtID: '',
        txtName: '',
        txtPrice: 0,
        discountPercent: 0,
        brand: '',
        seats: '',
        fuel: '',
        sample: false,
        imgProduct: '',
      });
      return;
    }
    if (this.props.item && this.props.item !== prevProps.item) {
      this.setState({
        txtID: this.props.item._id,
        txtName: this.props.item.name,
        txtPrice: this.props.item.listPrice ?? this.props.item.price,
        discountPercent: this.props.item.discountPercent || 0,
        brand: this.props.item.brand || '',
        seats: this.props.item.seats || '',
        fuel: this.props.item.fuel || '',
        sample: !!this.props.item.sample,
        cmbCategory: this.props.item.category?._id || '',
        imgProduct: productImage(this.props.item.image),
      });
    }
  }

  //Event-handlers
  previewImage(e) {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 6 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        e.target.value = '';
        alert(tr('Chọn ảnh JPG, PNG hoặc WebP tối đa 6 MB.', 'Select a JPG, PNG or WebP up to 6 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        this.setState({ imgProduct: evt.target.result });
      };
      reader.readAsDataURL(file);
    }
  }

  specs() {
    const { brand, fuel, seats, sample } = this.state;
    return {
      discountPercent: Number(this.state.discountPercent),
      brand,
      fuel,
      seats: seats ? Number(seats) : null,
      sample,
    };
  }

  btnAddClick(e) {
    e.preventDefault();
    const name = this.state.txtName;
    const price = Number(this.state.txtPrice);
    const percent = Number(this.state.discountPercent);
    if (!Number.isInteger(percent) || percent < 0 || percent > 99)
      return alert(tr('Nhập số nguyên từ 0 đến 99.', 'Enter a whole number from 0 to 99.'));
    const category = this.state.cmbCategory;
    const image = this.state.imgProduct.replace(/^data:image\/[a-z]+;base64,/, ''); // remove "data:image/...;base64,"
    if (name && Number.isSafeInteger(price) && price > 0 && category && image) {
      const prod = { name, price, category, image, ...this.specs() };
      this.apiPostProduct(prod);
    } else {
      alert(tr('Vui lòng nhập tên xe, giá, danh mục và ảnh.', 'Enter model, price, category and image.'));
    }
  }

  btnUpdateClick(e) {
    e.preventDefault();
    const id = this.state.txtID;
    const name = this.state.txtName;
    const price = Number(this.state.txtPrice);
    const percent = Number(this.state.discountPercent);
    if (!Number.isInteger(percent) || percent < 0 || percent > 99)
      return alert(tr('Nhập số nguyên từ 0 đến 99.', 'Enter a whole number from 0 to 99.'));
    const category = this.state.cmbCategory;
    const image = this.state.imgProduct.replace(/^data:image\/[a-z]+;base64,/, ''); // remove "data:image/...;base64,"
    if (id && name && Number.isSafeInteger(price) && price > 0 && category && image) {
      const prod = { name, price, category, image, ...this.specs() };
      this.apiPutProduct(id, prod);
    } else {
      alert(
        tr(
          'Chọn xe và nhập đủ tên, giá, danh mục và ảnh.',
          'Choose a car and provide model, price, category and image.',
        ),
      );
    }
  }

  btnDeleteClick(e) {
    e.preventDefault();
    if (window.confirm(tr('Xóa xe này khỏi kho?', 'Remove this car from inventory?'))) {
      const id = this.state.txtID;
      if (id) {
        this.apiDeleteProduct(id);
      } else {
        alert(tr('Vui lòng chọn một xe.', 'Please select a vehicle.'));
      }
    }
  }

  //APIs
  apiGetCategories() {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .get('/api/admin/categories', config)
      .then((res) => {
        const result = res.data;
        this.setState((prev) => ({
          categories: result,
          cmbCategory: prev.cmbCategory || result[0]?._id || '',
        }));
      })
      .catch((error) => {
        if (error.response?.status !== 401)
          alert(
            tr(
              'Yêu cầu thất bại. Hãy kiểm tra dữ liệu rồi thử lại.',
              'Request failed. Please check your input and retry.',
            ),
          );
      });
  }

  apiPostProduct(prod) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .post('/api/admin/products', prod, config)
      .then((res) => {
        const result = res.data;
        if (result) {
          alert(tr('Thêm sản phẩm thành công!', 'Vehicle added!'));
          this.apiGetProducts();
        } else {
          alert(tr('Thêm sản phẩm thất bại!', 'Failed to add vehicle.'));
        }
      })
      .catch((error) => {
        if (error.response?.status !== 401)
          alert(
            tr(
              'Yêu cầu thất bại. Hãy kiểm tra dữ liệu rồi thử lại.',
              'Request failed. Please check your input and retry.',
            ),
          );
      });
  }

  apiPutProduct(id, prod) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .put('/api/admin/products/' + id, prod, config)
      .then((res) => {
        const result = res.data;
        if (result) {
          alert(tr('Cập nhật sản phẩm thành công!', 'Vehicle updated!'));
          this.apiGetProducts();
        } else {
          alert(tr('Cập nhật sản phẩm thất bại!', 'Failed to update vehicle.'));
        }
      })
      .catch((error) => {
        if (error.response?.status !== 401)
          alert(
            tr(
              'Yêu cầu thất bại. Hãy kiểm tra dữ liệu rồi thử lại.',
              'Request failed. Please check your input and retry.',
            ),
          );
      });
  }

  apiDeleteProduct(id) {
    const config = { headers: { 'x-access-token': this.context.token } };
    axios
      .delete('/api/admin/products/' + id, config)
      .then((res) => {
        const result = res.data;
        if (result) {
          alert(tr('Xóa sản phẩm thành công!', 'Vehicle removed!'));
          this.apiGetProducts();
        } else {
          alert(tr('Xóa sản phẩm thất bại!', 'Failed to remove vehicle!'));
        }
      })
      .catch((error) => {
        if (error.response?.status !== 401)
          alert(
            tr(
              'Yêu cầu thất bại. Hãy kiểm tra dữ liệu rồi thử lại.',
              'Request failed. Please check your input and retry.',
            ),
          );
      });
  }

  apiGetProducts() {
    this.props.refreshProducts();
  }
}

export default ProductDetail;
