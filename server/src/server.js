import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import http from 'http';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import cartRoutes from './routes/cart.js';
import slotRoutes from './routes/slots.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import { notFound, errorHandler } from './middleware/error.js';
import User from './models/User.js';
import CafeteriaShop from './models/CafeteriaShop.js';
import FoodItem from './models/FoodItem.js';
import BreakSchedule from './models/BreakSchedule.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true } });
app.set('io', io);

io.on('connection', socket => {
  socket.on('room:join', ({ role, id, shop }) => {
    if (role === 'student' && id) socket.join(`student:${id}`);
    if (role === 'owner' && shop) socket.join(`shop:${shop}`);
  });
});

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'CampusBite API' }));
app.use('/api/auth', authRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT || 5000);
connectDB(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campusbite')
  .then(async () => {
    await ensureLocalData();
    server.listen(port, () => console.log(`CampusBite API listening on http://localhost:${port}`));
  })
  .catch(error => { console.error('Failed to start server:', error.message); process.exit(1); });

async function ensureLocalData() {
  if (await User.exists({})) return;
  const admin = await User.create({ name: 'Campus Admin', email: 'admin@campusbite.edu', password: 'Admin@123', role: 'admin' });
  await User.create({ name: 'Arjun Kumar', email: 'student@campusbite.edu', password: 'Student@123', role: 'student', registerNumber: 'CSE2024001', department: 'Computer Science', year: '2nd Year', section: 'A' });
  const shopData = [
    ['Main Food Court', 'Comfort food, biryani and daily meals', 'Block A', '08:00', '18:00'],
    ['Snacks Corner', 'Quick bites for busy breaks', 'Student Plaza', '09:00', '17:30'],
    ['Fresh Juice Centre', 'Fresh juices and smoothies', 'Garden Wing', '08:30', '16:30'],
    ['Bakery Shop', 'Baked treats and refreshments', 'Central Hall', '08:00', '17:00'],
    ['South Indian Meals', 'Authentic South Indian favourites', 'Block B', '07:30', '15:30'],
    ['Fast Food Corner', 'Burgers, pizzas and wraps', 'Sports Complex', '10:00', '18:30']
  ];
  for (let i = 0; i < shopData.length; i++) {
    const [name, description, location, openingTime, closingTime] = shopData[i];
    const owner = await User.create({ name: `${name} Owner`, email: `owner${i + 1}@campusbite.edu`, phone: `+91990000000${i + 1}`, password: 'Owner@123', role: 'owner' });
    const shop = await CafeteriaShop.create({ name, description, location, openingTime, closingTime, owner: owner._id, image: `https://images.unsplash.com/photo-${[1520201163981,1555396273,1622597467836,1509440159596,1601050690597,1568901346375][i]}?auto=format&fit=crop&w=900&q=80` });
    owner.shop = shop._id;
    await owner.save();
  }
  const shops = await CafeteriaShop.find();
  const menu = [
    ['Masala Dosa', 'Crispy dosa with spiced potato', 'Breakfast', 70, 20],
    ['Veg Biryani', 'Fragrant rice with vegetables', 'Lunch', 110, 15],
    ['Samosa', 'Golden pastry with potato filling', 'Snacks', 25, 30],
    ['Fresh Lime Juice', 'Cold lime refresher', 'Beverages', 45, 25],
    ['Chocolate Brownie', 'Warm chocolate brownie', 'Desserts', 65, 18],
    ['Chicken Burger', 'Grilled chicken burger', 'Fast Food', 140, 12]
  ];
  for (let i = 0; i < shops.length; i++) {
    for (let j = 0; j < menu.length; j++) {
      const [name, description, category, price, quantity] = menu[(j + i) % menu.length];
      await FoodItem.create({ shop: shops[i]._id, name: i === 0 && j === 0 ? 'Chicken Biryani' : name, description, category, price: price + i * 5, quantity, available: true, prepMinutes: 10 + (j % 3) * 5 });
    }
  }
  await BreakSchedule.create({ department: 'Computer Science', year: '2nd Year', section: 'A', day: 'Monday', startTime: '11:00', endTime: '11:15' });
  console.log('Embedded database seeded');
  void admin;
}
