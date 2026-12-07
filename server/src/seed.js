import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import CafeteriaShop from './models/CafeteriaShop.js';
import FoodItem from './models/FoodItem.js';
import BreakSchedule from './models/BreakSchedule.js';

await connectDB(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusbite');
await Promise.all([User.deleteMany(), CafeteriaShop.deleteMany(), FoodItem.deleteMany(), BreakSchedule.deleteMany()]);

const admin = await User.create({ name: 'Campus Admin', email: 'admin@campusbite.edu', password: 'Admin@123', role: 'admin' });
const student = await User.create({ name: 'Arjun Kumar', email: 'student@campusbite.edu', password: 'Student@123', role: 'student', registerNumber: 'CSE2024001', department: 'Computer Science', year: '2nd Year', section: 'A' });

const shopData = [
  ['Main Food Court', 'Comfort food, biryani and daily meals', 'Chennai Campus, Block A', '08:00', '18:00'],
  ['Snacks Corner', 'Quick bites for busy breaks', 'Student Plaza', '09:00', '17:30'],
  ['Fresh Juice Centre', 'Fresh juices and smoothies', 'Garden Wing', '08:30', '16:30'],
  ['Bakery Shop', 'Baked treats and refreshments', 'Central Hall', '08:00', '17:00'],
  ['South Indian Meals', 'Authentic South Indian favourites', 'Block B', '07:30', '15:30'],
  ['Fast Food Corner', 'Burgers, pizzas and wraps', 'Sports Complex', '10:00', '18:30']
];
const shops = [];
for (let i = 0; i < shopData.length; i++) {
  const [name, description, location, openingTime, closingTime] = shopData[i];
  const owner = await User.create({ name: `${name} Owner`, email: `owner${i + 1}@campusbite.edu`, phone: `+91990000000${i + 1}`, password: 'Owner@123', role: 'owner' });
  const shop = await CafeteriaShop.create({ name, description, location, openingTime, closingTime, owner: owner._id, image: `https://images.unsplash.com/photo-${[1520201163981,1555396273,1622597467836,1509440159596,1601050690597,1568901346375][i]}?auto=format&fit=crop&w=900&q=80` });
  owner.shop = shop._id;
  await owner.save();
  shops.push(shop);
}

const menu = [
  ['Masala Dosa', 'Crispy dosa with spiced potato', 'Breakfast', 70, 20], ['Veg Biryani', 'Fragrant rice with vegetables', 'Lunch', 110, 15],
  ['Samosa', 'Golden pastry with potato filling', 'Snacks', 25, 30], ['Fresh Lime Juice', 'Cold lime refresher', 'Beverages', 45, 25],
  ['Chocolate Brownie', 'Warm chocolate brownie', 'Desserts', 65, 18], ['Chicken Burger', 'Grilled chicken burger', 'Fast Food', 140, 12]
];
for (let i = 0; i < shops.length; i++) {
  for (let j = 0; j < menu.length; j++) {
    const [name, description, category, price, quantity] = menu[(j + i) % menu.length];
    await FoodItem.create({ shop: shops[i]._id, name: i === 0 && j === 0 ? 'Chicken Biryani' : name, description, category, price: price + i * 5, quantity, available: true, prepMinutes: 10 + (j % 3) * 5, image: `https://images.unsplash.com/photo-${[1563379926898,1512621776951,1601050690117,1622597467836,1606313564200,1568901346375][j]}?auto=format&fit=crop&w=700&q=80` });
  }
}
await BreakSchedule.create([
  { department: 'Computer Science', year: '2nd Year', section: 'A', day: 'Monday', startTime: '11:00', endTime: '11:15' },
  { department: 'Mechanical', year: '2nd Year', section: 'B', day: 'Monday', startTime: '10:30', endTime: '10:45' }
]);
console.log(`Seeded CampusBite. Admin: admin@campusbite.edu / Admin@123`);
console.log(`Student: student@campusbite.edu / Student@123`);
console.log(`Owner: owner1@campusbite.edu / Owner@123`);
await mongoose.disconnect();
