import { Link } from 'react-router-dom';
import productImage from '../utils/productImage';
import money from '../utils/money';
import React, { Component } from "react";
import MyContext from "../contexts/MyContext";
import withRouter from "../utils/withRouter";

class Cart extends Component {
    static contextType = MyContext;

    constructor(props) {
        super(props);
        this.state = {
            message: "",
        };
    }

    handleQuantityChange = (productId, newQuantity) => {
        if (newQuantity < 1) newQuantity = 1;
        if (newQuantity > 99) newQuantity = 99;
        this.context.updateCartQuantity(productId, newQuantity);
    };

    handleProceedToCheckout = () => {
        const { mycart } = this.context;
        if (mycart.length === 0) {
            this.setState({ message: "Giỏ hàng đang trống." });
            return;
        }
        const token = this.context.token;
        if (!token) {
            this.setState({ message: "Vui lòng đăng nhập để đặt xe." });
            this.props.navigate("/login", { state: { returnTo: "/checkout" } });
            return;
        }
        this.setState({ message: "" });
        this.props.navigate("/checkout");
    };

    render() {
        const { mycart = [], removeFromCart } = this.context;
        const { message } = this.state;
        const totalPrice = mycart.reduce((sum, item) => sum + item.price * item.quantity, 0);

        return (
            <div className="container my-5">
                <h2 className="mb-4 text-center text-primary">Giỏ hàng</h2>
                {this.context.cartError && <p role="alert">{this.context.cartError} {this.context.cartBusy && <button onClick={this.context.retryCart}>Thử lại</button>}</p>}
                {message && <div className="alert alert-warning text-center">{message}</div>}
                {mycart.length === 0 ? (
                    <p className="text-center text-muted">Giỏ hàng đang trống. <Link className="text-primary" to="/inventory">Chọn xe</Link></p>
                ) : (
                    <div className="card shadow-sm rounded-4 p-4">
                        <div className="table-responsive"><table className="table align-middle text-center">
                            <thead className="table-light">
                                <tr>
                                    <th>Xe</th>
                                    <th>Đơn giá</th>
                                    <th>Số lượng</th>
                                    <th>Thành tiền</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {mycart.map((item) => (
                                    <tr key={item._id}>
                                        <td className="fw-semibold"><Link to={'/product/'+item._id}><img alt="" src={productImage(item)} width="100" className="d-block mx-auto"/>{item.name}</Link></td>
                                        <td className="text-success">{money(item.price)}</td>
                                        <td>
                                            <input
                                                type="number" aria-label={'Số lượng '+item.name}
                                                className="form-control mx-auto text-center"
                                                style={{ width: "80px", borderRadius: "0.5rem" }}
                                                disabled={this.context.cartBusy} value={item.quantity}
                                                min="1"
                                                max="99"
                                                onChange={(e) =>
                                                    this.handleQuantityChange(item._id, parseInt(e.target.value) || 1)
                                                }
                                            />
                                        </td>
                                        <td className="fw-bold text-success">
                                            {money(item.price * item.quantity)}
                                        </td>
                                        <td>
                                            <button
                                                className="btn btn-outline-danger btn-sm rounded-pill"
                                                disabled={this.context.cartBusy} onClick={() => removeFromCart(item._id)}
                                            >
                                                Xóa
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table></div>

                        <div className="d-flex justify-content-between align-items-center border-top pt-4">
                            <h5 className="mb-0">Tổng cộng</h5>
                            <h4 className="fw-bold text-success mb-0">{money(totalPrice)}</h4>
                        </div>

                        <button
                            className="btn btn-primary mt-4 w-100 py-2 rounded-pill"
                            disabled={this.context.cartBusy} onClick={this.handleProceedToCheckout}
                        >
                            Tiếp tục đặt xe
                        </button>
                    </div>
                )}
            </div>
        );
    }
}

export default withRouter(Cart);