const { Unit,notify } = require('./Market');
const {Product}=require('./Models');
const { Order, Cart } = require("./Models");
const mongoose = require("mongoose");

const OrderDAO = {
    async createOrder(order) {
        try {
            return await mongoose.connection.transaction(async session => {
                for(const row of order.items){
                    const car=await Product.findById(row.product._id).session(session);
                    if(!car||car.price!==row.product.price)throw new Error('soldOut');
                    if(!car.managed)continue;
                    for(let i=0;i<row.quantity;i++){
                        const unit=await Unit.findOneAndUpdate({product:car._id,soldAt:null,order:null,
                            $or:[{until:null},{until:{$lte:new Date()}}]},{$set:{order:order._id},$unset:{hold:1,until:1}},{session});
                        if(!unit)throw new Error('soldOut');
                    }
                }
                const savedOrder = await new Order(order).save({ session });
                await Cart.updateOne({ 'customer._id': order.customer._id }, {
                    $pull: { items: { 'product._id': { $in: order.items.map(row => row.product._id) } } }
                }, { session });
                return savedOrder;
            });
        } catch (error) {
            if(error.message==='soldOut')return {soldOut:true};
            console.error('Order write failed', error.code);
            return null;
        }
    },

    async getOrdersByCustomer(customerId) {
        try {
            if (!mongoose.Types.ObjectId.isValid(customerId)) {
                console.error("Invalid customerId for getOrdersByCustomer:", customerId);
                return [];
            }
            const orders = await Order.find({ "customer._id": customerId })
                .sort({ cdate: -1 });

            return orders;
        } catch (error) {
            console.error("❌ Error fetching customer orders:", error.message, error.stack);
            return [];
        }
    },

    async find() {
        try {
            const orders = await Order.find()
                .sort({ cdate: -1 });

            return orders;
        } catch (error) {
            console.error("❌ Error fetching all orders:", error.message, error.stack);
            return [];
        }
    },

    async updateOrderStatus(orderId, status) {
        try {
            if (!mongoose.Types.ObjectId.isValid(orderId)) {
                console.error("Invalid orderId for updateOrderStatus:", orderId);
                return null;
            }
            return await mongoose.connection.transaction(async session=>{
                const order=await Order.findOneAndUpdate({_id:orderId,status:{$nin:['Cancelled','Delivered']}},{status},{new:true,session});
                if(!order)return null;
                if(status==='Cancelled')await Unit.updateMany({order:orderId},{$unset:{order:1}},{session});
                if(status==='Delivered')for(const row of order.items){
                    await Unit.updateMany({order:orderId,product:row.product._id},{soldAt:new Date(),price:row.product.price},{session});
                }
                const labels={Pending:'chờ duyệt',Approved:'đã duyệt',Shipped:'đang giao',Delivered:'đã giao',Cancelled:'đã hủy'};
                await notify(order.customer._id,'Đơn '+orderId.slice(-6)+' · '+labels[status],'/orders',session);
                return order;
            });
        } catch (error) {
            console.error("❌ Error updating order status:", error.message, error.stack);
            return null;
        }
    }
};

module.exports = OrderDAO;