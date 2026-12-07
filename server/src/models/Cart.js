import mongoose from 'mongoose';

const cartSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'CafeteriaShop' },
  items: [{
    food: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    quantity: { type: Number, required: true, min: 1 }
  }],
  collectionDate: String,
  collectionTime: String
}, { timestamps: true });

export default mongoose.model('Cart', cartSchema);
