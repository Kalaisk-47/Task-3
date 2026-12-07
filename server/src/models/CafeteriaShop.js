import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: String,
  image: String,
  location: String,
  openingTime: { type: String, default: '08:00' },
  closingTime: { type: String, default: '17:00' },
  slotCapacity: { type: Number, default: 12, min: 1 },
  active: { type: Boolean, default: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model('CafeteriaShop', shopSchema);
