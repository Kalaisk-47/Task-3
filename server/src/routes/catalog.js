import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import CafeteriaShop from '../models/CafeteriaShop.js';
import FoodItem from '../models/FoodItem.js';

const router = Router();

router.get('/shops', async (req, res, next) => {
  try { res.json(await CafeteriaShop.find({ active: true }).populate('owner', 'name email')); } catch (error) { next(error); }
});

router.post('/shops', protect, authorize('admin'), async (req, res, next) => {
  try { res.status(201).json(await CafeteriaShop.create(req.body)); } catch (error) { next(error); }
});

router.patch('/shops/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const shop = await CafeteriaShop.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    res.json(shop);
  } catch (error) { next(error); }
});

router.get('/shops/:shopId/menu', async (req, res, next) => {
  try {
    const shop = await CafeteriaShop.findOne({ _id: req.params.shopId, active: true });
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    const items = await FoodItem.find({ shop: shop._id });
    res.json({ shop, items });
  } catch (error) { next(error); }
});

router.post('/shops/:shopId/menu', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    if (req.user.role === 'owner' && String(req.user.shop) !== req.params.shopId) return res.status(403).json({ message: 'This is not your assigned shop' });
    res.status(201).json(await FoodItem.create({ ...req.body, shop: req.params.shopId }));
  } catch (error) { next(error); }
});

router.patch('/menu/:id', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const item = await FoodItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Menu item not found' });
    if (req.user.role === 'owner' && String(req.user.shop) !== String(item.shop)) return res.status(403).json({ message: 'Permission denied' });
    Object.assign(item, req.body);
    await item.save();
    res.json(item);
  } catch (error) { next(error); }
});

router.delete('/menu/:id', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const item = await FoodItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Menu item not found' });
    if (req.user.role === 'owner' && String(req.user.shop) !== String(item.shop)) return res.status(403).json({ message: 'Permission denied' });
    await item.deleteOne();
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
