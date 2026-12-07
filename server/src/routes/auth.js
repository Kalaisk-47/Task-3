import { Router } from 'express';
import User from '../models/User.js';
import CafeteriaShop from '../models/CafeteriaShop.js';
import { protect, signToken } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, registerNumber, department, year, section } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email is already registered' });
    const safeRole = role === 'admin' || role === 'owner' ? 'student' : (role || 'student');
    const user = await User.create({ name, email, password, role: safeRole, registerNumber, department, year, section });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/register-worker', async (req, res, next) => {
  try {
    const { name, shopId, phone, password } = req.body;
    const normalizedPhone = typeof phone === 'string' ? phone.replace(/[\s()-]/g, '') : '';
    if (!name || !shopId || !normalizedPhone || !password) {
      return res.status(400).json({ message: 'Name, shop, phone number and password are required' });
    }
    if (!/^\+?[1-9]\d{7,14}$/.test(normalizedPhone)) {
      return res.status(400).json({ message: 'Enter a valid phone number' });
    }
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ phone: normalizedPhone })) {
      return res.status(409).json({ message: 'Phone number is already registered' });
    }
    const shop = await CafeteriaShop.findOne({ _id: shopId, active: true });
    if (!shop) return res.status(404).json({ message: 'Selected cafeteria shop is unavailable' });

    const phoneDigits = normalizedPhone.replace(/\D/g, '');
    const user = await User.create({
      name,
      email: `worker.${phoneDigits}@campusbite.local`,
      phone: normalizedPhone,
      password,
      role: 'owner',
      shop: shop._id
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, phone, password } = req.body;
    const identifier = typeof phone === 'string' ? phone.replace(/[\s()-]/g, '') : typeof email === 'string' ? email.trim().toLowerCase() : '';
    const user = await User.findOne({ $or: [{ email: identifier }, { phone: identifier }] }).select('+password');
    if (!user || !await user.comparePassword(password)) return res.status(401).json({ message: 'Invalid email or password' });
    if (!user.active) return res.status(403).json({ message: 'Your account is inactive' });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) { next(error); }
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, registerNumber: user.registerNumber, department: user.department, year: user.year, section: user.section, shop: user.shop };
}

export default router;
