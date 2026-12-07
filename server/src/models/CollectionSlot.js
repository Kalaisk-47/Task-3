import mongoose from 'mongoose';

const slotSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'CafeteriaShop', required: true, index: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  capacity: { type: Number, required: true, min: 1 },
  booked: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

slotSchema.index({ shop: 1, date: 1, time: 1 }, { unique: true });
export default mongoose.model('CollectionSlot', slotSchema);
