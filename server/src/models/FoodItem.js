import mongoose from 'mongoose';

const foodSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'CafeteriaShop', required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: String,
  image: String,
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  category: { type: String, enum: ['Breakfast', 'Lunch', 'Snacks', 'Beverages', 'Fast Food', 'Desserts'], required: true },
  available: { type: Boolean, default: true },
  prepMinutes: { type: Number, default: 10 }
}, { timestamps: true });

export default mongoose.model('FoodItem', foodSchema);
