import jwt from 'jsonwebtoken';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Not authorized, token missing');
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key');
    const result = await query('SELECT id, name, email, role, phone, status, avatar_url, created_at, updated_at FROM users WHERE id = $1', [decoded.id]);

    if (!result.rows || result.rows.length === 0) {
      res.status(401);
      throw new Error('Not authorized, user not found');
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    res.status(401);
    throw new Error('Not authorized, invalid token');
  }
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    throw new Error('Forbidden: insufficient permissions');
  }

  next();
};

export { protect, authorize };
