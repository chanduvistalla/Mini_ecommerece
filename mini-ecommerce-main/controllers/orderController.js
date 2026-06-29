const { ObjectId } = require('mongodb');
const asyncHandler = require('../middleware/asyncHandler');
const { getDb } = require('../config/db');

const addOrderItems = asyncHandler(async (req, res) => {
  const { orderItems, shippingAddress, paymentMethod } = req.body;

  if (!orderItems || orderItems.length === 0) {
    res.status(400);
    throw new Error('No order items provided');
  }

  if (!shippingAddress) {
    res.status(400);
    throw new Error('Shipping address is required');
  }

  const db = getDb();
  const processedItems = [];
  let calculatedTotalPrice = 0;

  for (const item of orderItems) {
    if (!ObjectId.isValid(item.product)) {
      res.status(400);
      throw new Error(`Invalid Product ID format: ${item.product}`);
    }

    const product = await db.collection('products').findOne({ _id: new ObjectId(item.product) });

    if (!product) {
      res.status(404);
      throw new Error(`Product not found with ID: ${item.product}`);
    }

    if (product.stock < item.quantity) {
      res.status(400);
      throw new Error(`Insufficient stock for product: ${product.name}. Available stock: ${product.stock}`);
    }

    const newStock = product.stock - item.quantity;
    await db.collection('products').updateOne(
      { _id: product._id },
      { $set: { stock: newStock } }
    );

    processedItems.push({
      product: product._id,
      name: product.name,
      quantity: Number(item.quantity),
      price: Number(product.price),
    });

    calculatedTotalPrice += product.price * item.quantity;
  }

  const orderData = {
    user: new ObjectId(req.user._id),
    orderItems: processedItems,
    shippingAddress,
    paymentMethod: paymentMethod || 'Cash on Delivery',
    totalPrice: calculatedTotalPrice,
    status: 'Pending',
    isPaid: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await db.collection('orders').insertOne(orderData);

  if (result.acknowledged) {
    res.status(201).json({
      success: true,
      order: {
        _id: result.insertedId,
        ...orderData,
      },
    });
  } else {
    res.status(400);
    throw new Error('Failed to create order');
  }
});

const getMyOrders = asyncHandler(async (req, res) => {
  const db = getDb();
  const orders = await db.collection('orders').find({ user: new ObjectId(req.user._id) }).toArray();
  
  res.json({
    success: true,
    count: orders.length,
    orders,
  });
});

const getOrderById = asyncHandler(async (req, res) => {
  const db = getDb();

  if (!ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid Order ID format');
  }

  const order = await db.collection('orders').findOne({ _id: new ObjectId(req.params.id) });

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to view this order');
  }

  const user = await db.collection('users').findOne(
    { _id: order.user },
    { projection: { name: 1, email: 1 } }
  );

  if (user) {
    order.user = user;
  }

  res.json({
    success: true,
    order,
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  if (!status || !validStatuses.includes(status)) {
    res.status(400);
    throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
  }

  const db = getDb();

  if (!ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid Order ID format');
  }

  const order = await db.collection('orders').findOne({ _id: new ObjectId(req.params.id) });

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const updateData = {
    status,
    updatedAt: new Date(),
  };

  if (status === 'Delivered') {
    updateData.deliveredAt = new Date();
  }

  await db.collection('orders').updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: updateData }
  );

  const updatedOrder = await db.collection('orders').findOne({ _id: new ObjectId(req.params.id) });

  res.json({
    success: true,
    order: updatedOrder,
  });
});

module.exports = {
  addOrderItems,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
};
