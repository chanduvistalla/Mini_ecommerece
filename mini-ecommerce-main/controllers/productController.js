const { ObjectId } = require('mongodb');
const asyncHandler = require('../middleware/asyncHandler');
const { getDb } = require('../config/db');

const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, category, stock } = req.body;

  if (!name || !description || price === undefined || !category || stock === undefined) {
    res.status(400);
    throw new Error('All fields (name, description, price, category, stock) are required');
  }

  const db = getDb();

  const productData = {
    name,
    description,
    price: Number(price),
    category,
    stock: Number(stock),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await db.collection('products').insertOne(productData);

  if (result.acknowledged) {
    res.status(201).json({
      success: true,
      product: {
        _id: result.insertedId,
        ...productData,
      },
    });
  } else {
    res.status(400);
    throw new Error('Failed to create product');
  }
});

const getProducts = asyncHandler(async (req, res) => {
  const db = getDb();
  const products = await db.collection('products').find({}).toArray();
  
  res.json({
    success: true,
    count: products.length,
    products,
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const db = getDb();

  if (!ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid Product ID format');
  }

  const product = await db.collection('products').findOne({ _id: new ObjectId(req.params.id) });

  if (product) {
    res.json({
      success: true,
      product,
    });
  } else {
    res.status(404);
    throw new Error('Product not found');
  }
});

const updateProduct = asyncHandler(async (req, res) => {
  const { name, description, price, category, stock } = req.body;
  const db = getDb();

  if (!ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid Product ID format');
  }

  const product = await db.collection('products').findOne({ _id: new ObjectId(req.params.id) });

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const updateData = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (price !== undefined) updateData.price = Number(price);
  if (category !== undefined) updateData.category = category;
  if (stock !== undefined) updateData.stock = Number(stock);
  updateData.updatedAt = new Date();

  await db.collection('products').updateOne(
    { _id: new ObjectId(req.params.id) },
    { $set: updateData }
  );

  const updatedProduct = await db.collection('products').findOne({ _id: new ObjectId(req.params.id) });

  res.json({
    success: true,
    product: updatedProduct,
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const db = getDb();

  if (!ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid Product ID format');
  }

  const product = await db.collection('products').findOne({ _id: new ObjectId(req.params.id) });

  if (product) {
    await db.collection('products').deleteOne({ _id: new ObjectId(req.params.id) });
    res.json({
      success: true,
      message: 'Product removed successfully',
    });
  } else {
    res.status(404);
    throw new Error('Product not found');
  }
});

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
