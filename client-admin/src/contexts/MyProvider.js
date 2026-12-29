import axios from 'axios';
import React, { Component } from 'react';
import MyContext from './MyContext';

class MyProvider extends Component {
    constructor(props) {
        super(props);
        this.state = {
            // Global state
            token: localStorage.getItem("tpv.admin.token") || '',
            username: localStorage.getItem('tpv.admin.username') || '',
            // Functions
            setToken: this.setToken,
            setUsername: this.setUsername
        };
    }

    setToken = (value) => {

        this.setState({ token: value });
        if (value) {
            localStorage.setItem("tpv.admin.token", value);
        } else {
            localStorage.removeItem("tpv.admin.token");
            localStorage.removeItem("tpv.admin.username");
            this.setState({ username: '' });
        }
    };

    setUsername = (value) => {
        localStorage.setItem('tpv.admin.username', value);
        this.setState({ username: value });
    };

    componentDidMount() {
        this.interceptor = axios.interceptors.response.use(undefined, error => {
            if (error.response?.status === 401 && error.config?.url?.startsWith('/api/admin/') && this.state.token) {
                this.setToken('');
            }
            return Promise.reject(error);
        });
    }

    componentWillUnmount() {
        axios.interceptors.response.eject(this.interceptor);
    }

    render() {
        return (
            <MyContext.Provider value={this.state}>
                {this.props.children}
            </MyContext.Provider>
        );
    }
}

export default MyProvider;