import { Link } from 'react-router-dom';
import axios from "axios";
import React, { Component } from "react";
import withRouter from "../utils/withRouter";

class Activate extends Component {
    constructor(props) {
        super(props);
        this.state = {
            _id: "",
            token: "",
            message: "",
        };
    }

    handleChange = (e) => {
        this.setState({ [e.target.name]: e.target.value });
    };

    handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post("/api/customer/activate", { _id: this.state._id.trim(), token: this.state.token.trim() });
            this.setState({ success: true, message: res.data.message });
        } catch (error) {
            this.setState({ message: error.response?.data?.message || "Kích hoạt không thành công" });
        }
    };

    render() {
        return (
            <div className="card mx-auto p-4 my-5" style={{width:"min(92%,480px)"}}>
                <h2>Kích hoạt tài khoản</h2>
                {this.state.message && <p role="status" className={this.state.success ? "text-success" : "text-danger"}>{this.state.message}</p>}
                {this.state.success ? <Link to="/login">Đăng nhập</Link> : <form onSubmit={this.handleSubmit}>
                    <input className="form-control mb-2" type="text" name="_id" aria-label="Mã khách hàng" placeholder="Mã khách hàng" onChange={this.handleChange} required />
                    <input className="form-control mb-2" type="text" name="token" aria-label="Mã kích hoạt" placeholder="Mã kích hoạt" onChange={this.handleChange} required />
                    <button className="btn btn-warning" type="submit">Kích hoạt</button>
                    <Link className="ms-3" to="/register">Gửi lại email kích hoạt</Link>
                </form>}
            </div>
        );
    }
}

export default withRouter(Activate);