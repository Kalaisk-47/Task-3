import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import CollectionSlot from '../models/CollectionSlot.js';
import CafeteriaShop from '../models/CafeteriaShop.js';

const router = Router();

router.get('/:shopId', async (req, res, next) => {
  try {
    const date = req.query.date;
    if (!date) return res.status(400).json({ message: 'Date is required' });
    const shop = await CafeteriaShop.findById(req.params.shopId);
    if (!shop) return res.status(404).json({ message: 'Shop not found' });
    const slots = [];
    const start = shop.openingTime ? Number(shop.openingTime.slice(0, 2)) * 60 + Number(shop.openingTime.slice(3)) : 480;
    const end = shop.closingTime ? Number(shop.closingTime.slice(0, 2)) * 60 + Number(shop.closingTime.slice(3)) : 1020;
    for (let minute = start; minute <= end; minute += 15) {
      const time = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
      const existing = await CollectionSlot.findOne({ shop: shop._id, date, time, active: true });
      const capacity = existing?.capacity ?? shop.slotCapacity;
      const booked = existing?.booked ?? 0;
      slots.push({ time, capacity, booked, available: booked < capacity });
    }
    res.json(slots);
  } catch (error) { next(error); }
});

export default router;
