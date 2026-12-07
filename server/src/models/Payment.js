import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  provider: { type: String, default: 'razorpay' },
  razorpayOrderId: { type: String, unique: true, sparse: true },
  razorpayPaymentId: String,
  razorpaySignature: String,
  cartFingerprint: String,
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['created', 'captured', 'failed', 'refunded'], default: 'created' }
}, { timestamps: true });

export default mongoose.model('Payment', paymentSchema);
