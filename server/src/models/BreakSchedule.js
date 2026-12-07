import mongoose from 'mongoose';

const breakSchema = new mongoose.Schema({
  department: { type: String, required: true },
  year: String,
  section: String,
  day: { type: String, default: 'Monday' },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true }
});

export default mongoose.model('BreakSchedule', breakSchema);
