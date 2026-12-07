import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import User from '../models/User.js';
import CafeteriaShop from '../models/CafeteriaShop.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/overview', async (req, res, next) => {
  try {
    const [students, shops, orders, payments] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      CafeteriaShop.countDocuments(),
      Order.find().populate('shop'),
      Payment.find({ status: 'captured' })
    ]);
    const revenue = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const shopSales = {};
    orders.forEach(order => {
      const name = order.shop?.name || 'Unknown';
      shopSales[name] = (shopSales[name] || 0) + (order.paymentStatus === 'paid' ? order.totalAmount : 0);
    });
    res.json({ students, shops: shops, orders: orders.length, revenue, pending: orders.filter(o => o.status !== 'Collected').length, shopSales });
  } catch (error) { next(error); }
});

router.get('/users', async (req, res, next) => {
  try { res.json(await User.find().populate('shop').sort({ createdAt: -1 })); } catch (error) { next(error); }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const allowed = {};
    if ('active' in req.body) allowed.active = req.body.active;
    if ('role' in req.body && ['student', 'owner', 'admin'].includes(req.body.role)) allowed.role = req.body.role;
    if ('shop' in req.body) allowed.shop = req.body.shop || null;
    const user = await User.findByIdAndUpdate(req.params.id, allowed, { new: true }).populate('shop');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) { next(error); }
});

router.get('/orders', async (req, res, next) => {
  try { res.json(await Order.find().populate('student shop').sort({ createdAt: -1 })); } catch (error) { next(error); }
});

router.get('/payments', async (req, res, next) => {
  try { res.json(await Payment.find().populate('student order').sort({ createdAt: -1 })); } catch (error) { next(error); }
});

export default router;
