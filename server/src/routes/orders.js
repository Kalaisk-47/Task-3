import { Router } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { protect, authorize } from '../middleware/auth.js';
import Cart from '../models/Cart.js';
import FoodItem from '../models/FoodItem.js';
import CollectionSlot from '../models/CollectionSlot.js';
import Payment from '../models/Payment.js';
import Order from '../models/Order.js';

const router = Router();
router.use(protect);

function razorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return null;
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
}

router.post('/demo-checkout', authorize('student'), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ student: req.user._id }).populate('shop').populate('items.food');
    if (!cart || !cart.items.length) return res.status(400).json({ message: 'Cart is empty' });

    let subtotal = 0;
    const orderItems = [];
    for (const row of cart.items) {
      const current = await FoodItem.findOneAndUpdate(
        { _id: row.food._id, shop: cart.shop._id, available: true, quantity: { $gte: row.quantity } },
        { $inc: { quantity: -row.quantity } },
        { new: true }
      );
      if (!current) return res.status(409).json({ message: 'Stock changed before the demo order was created' });
      subtotal += current.price * row.quantity;
      orderItems.push({ food: current._id, name: current.name, price: current.price, quantity: row.quantity });
    }

    const tax = Math.round(subtotal * 0.05 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    let slot = await CollectionSlot.findOne({ shop: cart.shop._id, date: cart.collectionDate, time: cart.collectionTime });
    if (!slot) slot = await CollectionSlot.create({ shop: cart.shop._id, date: cart.collectionDate, time: cart.collectionTime, capacity: cart.shop.slotCapacity });
    if (slot.booked >= slot.capacity) return res.status(409).json({ message: 'Collection slot is full' });
    slot.booked += 1;
    await slot.save();

    const payment = await Payment.create({
      student: req.user._id,
      provider: 'demo',
      amount: total,
      currency: 'INR',
      status: 'created'
    });
    const order = await Order.create({
      orderId: `CB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      token: `CBT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      student: req.user._id,
      shop: cart.shop._id,
      items: orderItems,
      subtotal,
      tax,
      totalAmount: total,
      collectionDate: cart.collectionDate,
      collectionTime: cart.collectionTime,
      paymentStatus: 'pending',
      payment: payment._id,
      status: 'Payment Pending'
    });
    payment.order = order._id;
    await payment.save();
    await Cart.findOneAndDelete({ student: req.user._id });
    const populated = await Order.findById(order._id).populate('shop student');
    req.app.get('io').to(`shop:${cart.shop._id}`).emit('order:new', populated);
    req.app.get('io').to(`student:${req.user._id}`).emit('order:update', populated);
    res.status(201).json({ ...populated.toObject(), demoPayment: true });
  } catch (error) { next(error); }
});

router.post('/create-payment', authorize('student'), async (req, res, next) => {
  try {
    const client = razorpayClient();
    if (!client) return res.status(503).json({ message: 'Razorpay is not configured on the server' });
    const cart = await Cart.findOne({ student: req.user._id }).populate('shop').populate('items.food');
    if (!cart || !cart.items.length) return res.status(400).json({ message: 'Cart is empty' });
    let subtotal = 0;
    for (const row of cart.items) {
      if (!row.food.available || row.quantity > row.food.quantity) return res.status(409).json({ message: `${row.food.name} is no longer available in the requested quantity` });
      subtotal += row.food.price * row.quantity;
    }
    const tax = Math.round(subtotal * 0.05 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    const fingerprint = crypto.createHash('sha256').update(JSON.stringify({
      shop: String(cart.shop._id),
      date: cart.collectionDate,
      time: cart.collectionTime,
      items: cart.items.map(row => ({ food: String(row.food._id), quantity: row.quantity })).sort((a, b) => a.food.localeCompare(b.food))
    })).digest('hex');
    const existing = await Payment.findOne({ student: req.user._id, cartFingerprint: fingerprint, status: 'created' }).populate('order');
    if (existing?.order && existing.order.paymentStatus === 'pending') {
      return res.json({ keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: existing.razorpayOrderId, amount: Math.round(total * 100), currency: 'INR', subtotal, tax, total, orderId: existing.order.orderId });
    }
    const razorpayOrder = await client.orders.create({ amount: Math.round(total * 100), currency: 'INR', receipt: `cb_${Date.now()}`, notes: { studentId: String(req.user._id), shopId: String(cart.shop._id) } });
    const payment = await Payment.create({ student: req.user._id, provider: 'razorpay', razorpayOrderId: razorpayOrder.id, amount: total, currency: 'INR', status: 'created', cartFingerprint: fingerprint });
    const orderItems = cart.items.map(row => ({ food: row.food._id, name: row.food.name, price: row.food.price, quantity: row.quantity }));
    const order = await Order.create({
      orderId: `CB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      token: `CBT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      student: req.user._id,
      shop: cart.shop._id,
      items: orderItems,
      subtotal,
      tax,
      totalAmount: total,
      collectionDate: cart.collectionDate,
      collectionTime: cart.collectionTime,
      paymentStatus: 'pending',
      payment: payment._id,
      status: 'Payment Pending'
    });
    payment.order = order._id;
    await payment.save();
    const populated = await Order.findById(order._id).populate('shop student');
    req.app.get('io').to(`shop:${cart.shop._id}`).emit('order:new', populated);
    req.app.get('io').to(`student:${req.user._id}`).emit('order:update', populated);
    res.json({ keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: razorpayOrder.id, amount: razorpayOrder.amount, currency: 'INR', subtotal, tax, total, orderId: order.orderId });
  } catch (error) { next(error); }
});

router.post('/verify-payment', authorize('student'), async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) return res.status(400).json({ message: 'Incomplete payment details' });
    const payment = await Payment.findOne({ razorpayOrderId, student: req.user._id });
    if (!payment) return res.status(404).json({ message: 'Payment record not found' });
    if (payment.status === 'captured') {
      const existingOrder = await Order.findById(payment.order).populate('shop student');
      return res.json(existingOrder);
    }
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
    if (expected !== razorpaySignature) {
      payment.status = 'failed';
      await payment.save();
      const failedOrder = await Order.findById(payment.order).populate('shop student');
      if (failedOrder) {
        failedOrder.paymentStatus = 'failed';
        failedOrder.status = 'Payment Failed';
        await failedOrder.save();
        req.app.get('io').to(`shop:${failedOrder.shop._id}`).emit('order:update', failedOrder);
        req.app.get('io').to(`student:${req.user._id}`).emit('order:update', failedOrder);
      }
      return res.status(400).json({ message: 'Payment signature verification failed' });
    }
    const cart = await Cart.findOne({ student: req.user._id }).populate('shop').populate('items.food');
    if (!cart?.items.length) return res.status(400).json({ message: 'Cart is empty' });

    let subtotal = 0;
    const orderItems = [];
    for (const row of cart.items) {
      if (!row.food.available || row.food.quantity < row.quantity) return res.status(409).json({ message: `${row.food.name} is no longer available in the requested quantity` });
      subtotal += row.food.price * row.quantity;
      orderItems.push({ food: row.food._id, name: row.food.name, price: row.food.price, quantity: row.quantity });
    }
    const tax = Math.round(subtotal * 0.05 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    if (Math.round(total * 100) !== payment.amount * 100) return res.status(409).json({ message: 'Payment amount does not match cart total' });

    const order = await Order.findOne({ _id: payment.order, student: req.user._id, paymentStatus: 'pending' });
    if (!order) return res.status(404).json({ message: 'Pending order was not found' });
    let slot = await CollectionSlot.findOne({ shop: cart.shop._id, date: cart.collectionDate, time: cart.collectionTime });
    if (!slot) slot = new CollectionSlot({ shop: cart.shop._id, date: cart.collectionDate, time: cart.collectionTime, capacity: cart.shop.slotCapacity });
    if (slot.booked >= slot.capacity) return res.status(409).json({ message: 'Collection slot is full' });

    for (const row of cart.items) {
      const reserved = await FoodItem.findOneAndUpdate(
        { _id: row.food._id, shop: cart.shop._id, available: true, quantity: { $gte: row.quantity } },
        { $inc: { quantity: -row.quantity } },
        { new: true }
      );
      if (!reserved) return res.status(409).json({ message: `${row.food.name} is no longer available in the requested quantity` });
    }
    slot.booked += 1;
    await slot.save();

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = 'captured';
    await payment.save();
    order.items = orderItems;
    order.subtotal = subtotal;
    order.tax = tax;
    order.totalAmount = total;
    order.paymentStatus = 'paid';
    order.status = 'Payment Successful';
    await order.save();
    await Cart.findOneAndDelete({ student: req.user._id });
    const populated = await Order.findById(order._id).populate('shop student');
    req.app.get('io').to(`shop:${cart.shop._id}`).emit('order:update', populated);
    req.app.get('io').to(`student:${req.user._id}`).emit('order:update', populated);
    res.json(populated);
  } catch (error) { next(error); }
});

router.post('/cancel-payment', authorize('student'), async (req, res, next) => {
  try {
    const { razorpayOrderId } = req.body;
    const payment = await Payment.findOne({ razorpayOrderId, student: req.user._id, status: 'created' });
    if (!payment) return res.status(404).json({ message: 'Pending payment was not found' });
    payment.status = 'failed';
    await payment.save();
    const order = await Order.findById(payment.order).populate('shop student');
    if (order) {
      order.paymentStatus = 'failed';
      order.status = 'Payment Failed';
      await order.save();
      req.app.get('io').to(`shop:${order.shop._id}`).emit('order:update', order);
      req.app.get('io').to(`student:${req.user._id}`).emit('order:update', order);
    }
    res.json({ message: 'Payment cancelled' });
  } catch (error) { next(error); }
});

router.get('/my', authorize('student'), async (req, res, next) => {
  try { res.json(await Order.find({ student: req.user._id }).populate('shop').sort({ createdAt: -1 })); } catch (error) { next(error); }
});

router.get('/shop', authorize('owner'), async (req, res, next) => {
  try {
    if (!req.user.shop) return res.json([]);
    res.json(await Order.find({ shop: req.user.shop }).populate('student').populate('shop').sort({ collectionDate: 1, collectionTime: 1 }));
  } catch (error) { next(error); }
});

router.patch('/:id/status', authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const allowed = ['Order Received', 'Preparing', 'Ready for Collection', 'Collected'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid order status' });
    const order = await Order.findById(req.params.id).populate('shop student');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (req.user.role === 'owner' && String(req.user.shop) !== String(order.shop._id)) return res.status(403).json({ message: 'Permission denied' });
    if (order.paymentStatus !== 'paid' && req.body.status !== 'Payment Pending') {
      return res.status(409).json({ message: 'Order cannot be prepared until payment is confirmed' });
    }
    order.status = req.body.status;
    if (req.body.status === 'Collected') order.collectedAt = new Date();
    await order.save();
    req.app.get('io').to(`student:${order.student._id}`).emit('order:update', order);
    req.app.get('io').to(`shop:${order.shop._id}`).emit('order:update', order);
    res.json(order);
  } catch (error) { next(error); }
});

router.post('/collect/:token', authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const order = await Order.findOne({ token: req.params.token }).populate('shop student');
    if (!order) return res.status(404).json({ message: 'Invalid collection token' });
    if (req.user.role === 'owner' && String(req.user.shop) !== String(order.shop._id)) return res.status(403).json({ message: 'Permission denied' });
    if (order.paymentStatus !== 'paid') return res.status(409).json({ message: 'Order cannot be collected until payment is confirmed' });
    if (order.status === 'Collected') return res.status(409).json({ message: 'This token has already been used' });
    order.status = 'Collected';
    order.collectedAt = new Date();
    await order.save();
    req.app.get('io').to(`student:${order.student._id}`).emit('order:update', order);
    res.json(order);
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('shop student');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (req.user.role === 'student' && String(order.student._id) !== String(req.user._id)) return res.status(403).json({ message: 'Permission denied' });
    res.json(order);
  } catch (error) { next(error); }
});

export default router;
