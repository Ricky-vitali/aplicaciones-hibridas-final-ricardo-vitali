import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { createError } from '../utils/httpError.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const toAuthUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

export const registerUser = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) throw createError(409, 'Email already in use');

  // Solo se toman name, email y password: el rol no se puede elegir al registrarse.
  const user = await User.create({ name, email, password });
  return { token: generateToken(user._id), user: toAuthUser(user) };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) throw createError(401, 'Invalid credentials');

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw createError(401, 'Invalid credentials');

  return { token: generateToken(user._id), user: toAuthUser(user) };
};

export const getMe = async (userId) => {
  const user = await User.findById(userId).select('-password');
  if (!user) throw createError(404, 'User not found');
  return user;
};
