import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  token: { type: String, required: true, unique: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'CafeteriaShop', required: true, index: true },
  items: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name: String,
    price: Number,
    quantity: Number
  }],
  subtotal: Number,
  tax: Number,
  totalAmount: { type: Number, required: true },
  collectionDate: { type: String, required: true },
  collectionTime: { type: String, required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  status: { type: String, enum: ['Payment Pending', 'Payment Failed', 'Payment Successful', 'Order Received', 'Preparing', 'Ready for Collection', 'Collected'], default: 'Order Received' },
  collectedAt: Date
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
