const bcrypt = require('bcryptjs');
const { ObjectId } = require('mongodb');
const asyncHandler = require('../middleware/asyncHandler');
const { getDb } = require('../config/db');
const generateToken = require('../utils/generateToken');

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Please add all fields: name, email, password');
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  if (!emailRegex.test(email)) {
    res.status(400);
    throw new Error('Please add a valid email address');
  }

  const db = getDb();
  const normalizedEmail = email.toLowerCase().trim();

  const userExists = await db.collection('users').findOne({ email: normalizedEmail });

  if (userExists) {
    res.status(400);
    throw new Error('User already exists');
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const result = await db.collection('users').insertOne({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: role || 'customer',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  if (result.acknowledged) {
    res.status(201).json({
      success: true,
      _id: result.insertedId,
      name,
      email: normalizedEmail,
      role: role || 'customer',
      token: generateToken(result.insertedId),
    });
  } else {
    res.status(400);
    throw new Error('Invalid user data');
  }
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  const db = getDb();
  const normalizedEmail = email.toLowerCase().trim();

  const user = await db.collection('users').findOne({ email: normalizedEmail });

  if (user && (await bcrypt.compare(password, user.password))) {
    res.json({
      success: true,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } else {
    res.status(401);
    throw new Error('Invalid email or password');
  }
});

const logoutUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully. Please clear the token from client-side storage.',
  });
});

const getUserProfile = asyncHandler(async (req, res) => {
  const db = getDb();
  const user = await db.collection('users').findOne(
    { _id: new ObjectId(req.user._id) },
    { projection: { password: 0 } }
  );

  if (user) {
    res.json({
      success: true,
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getUserProfile,
};
