import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import Cart from '../models/Cart.js';
import CafeteriaShop from '../models/CafeteriaShop.js';
import FoodItem from '../models/FoodItem.js';

const router = Router();
router.use(protect, authorize('student'));

router.get('/', async (req, res, next) => {
  try { res.json(await Cart.findOne({ student: req.user._id }).populate('shop').populate('items.food')); } catch (error) { next(error); }
});

router.put('/', async (req, res, next) => {
  try {
    const { shopId, items = [], collectionDate, collectionTime } = req.body;
    if (!shopId || !Array.isArray(items) || !items.length) return res.status(400).json({ message: 'A shop and at least one item are required' });
    if (!collectionDate || !collectionTime) return res.status(400).json({ message: 'Collection date and time are required' });
    const shop = await CafeteriaShop.findOne({ _id: shopId, active: true });
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    const normalized = [];
    for (const row of items) {
      const food = await FoodItem.findOne({ _id: row.foodId || row.food, shop: shopId, available: true });
      if (!food) return res.status(400).json({ message: 'One or more items are unavailable' });
      if (!Number.isInteger(row.quantity) || row.quantity < 1) return res.status(400).json({ message: 'Invalid quantity' });
      if (row.quantity > food.quantity) return res.status(400).json({ message: `${food.name} has limited stock` });
      normalized.push({ food: food._id, quantity: row.quantity });
    }
    const cart = await Cart.findOneAndUpdate(
      { student: req.user._id },
      { student: req.user._id, shop: shopId, items: normalized, collectionDate, collectionTime },
      { upsert: true, new: true, runValidators: true }
    ).populate('shop').populate('items.food');
    res.json(cart);
  } catch (error) { next(error); }
});

router.delete('/', async (req, res, next) => {
  try { await Cart.findOneAndDelete({ student: req.user._id }); res.status(204).end(); } catch (error) { next(error); }
});

export default router;
