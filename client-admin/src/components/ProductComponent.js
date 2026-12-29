import productImage from '../utils/productImage';
import money from '../utils/money';
import axios from 'axios';
import React, {Component} from 'react';
import MyContext from '../contexts/MyContext';
import ProductDetail from './ProductDetailComponent';

class Product extends Component {
    static contextType = MyContext; // using this.context to access global state
    constructor(props) {
        super(props);
        this.state = {
            products: [],
            noPages: 0,
            curPage: 1,
            itemSelected: null
        };
    }
    render() {
        const prods = this.state.products.map((item) => {
            return (
                <tr key={item._id} onClick={() => this.trItemClick(item)}>
                    <td>{item._id}</td>
                    <td>{item.name}{item.sample && <small className="d-block text-muted">Xe mẫu</small>}</td>
                    <td>{money(item.price)}</td>
                    <td>{new Date(item.cdate).toLocaleString()}</td>
                    <td>{item.category?.name || '—'}</td>
                    <td>
                        <img src={productImage(item.image)} className="img-thumbnail" width="100" alt="Product" />
                    </td>
                </tr>
            );
        });
        const pagination = Array.from({ length: this.state.noPages }, (_, index) => {
            if ((index + 1) === this.state.curPage) {
                return (<span key={index} className="fw-bold mx-2">| <b>{index + 1}</b> |</span>);
            } else {
                return (<span key={index} className="text-primary mx-2" style={{ cursor: 'pointer' }} onClick={() => this.lnkPageClick(index + 1)}>| {index + 1} |</span>);
            }
        });
        return (
            <div className="container mt-4">
                <div className="row">
                    <div className="col-md-8">
                        <h2 className="text-center text-primary mb-4">Danh sách xe</h2>
                        <div className="table-responsive"><table className="table table-striped table-bordered">
                            <thead className="table-dark">
                                <tr>
                                    <th>ID</th>
                                    <th>Tên</th>
                                    <th>Giá</th>
                                    <th>Ngày tạo</th>
                                    <th>Kiểu dáng</th>
                                    <th>Ảnh</th>
                                </tr>
                            </thead>
                            <tbody>
                                {prods}
                                <tr>
                                    <td colSpan="6" className="text-center">{pagination}</td>
                                </tr>
                            </tbody>
                        </table></div>
                    </div>
                    <div className="col-md-4">
                        <ProductDetail item={this.state.itemSelected} refreshProducts={() => this.apiGetProducts(this.state.curPage)} />
                    </div>
                </div>
            </div>
        );
    }

    componentDidMount() {
        this.apiGetProducts(this.state.curPage);
    }


    //Event handlers
    lnkPageClick(index) {
        this.apiGetProducts(index);
    }

    trItemClick(item) {
        this.setState({itemSelected: item});
    }

    //APIs
    apiGetProducts(page) {
        const config = {headers: {'x-access-token': this.context.token}};
        axios.get('/api/admin/products?page=' + page, config).then((res) => {
            const result = res.data;
            this.setState({products: result.products, noPages: result.noPages, curPage: result.curPage});
        }).catch(error => { if (error.response?.status !== 401) alert('Yêu cầu thất bại. Hãy kiểm tra dữ liệu rồi thử lại.'); });
    }
}

export default Product;