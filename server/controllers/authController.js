import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken, { generateRefreshToken } from '../utils/generateToken.js';

export const registerOwner = asyncHandler(async (req, res) => {
  const { name, email, password, phone, company_name, address, city, state, country } = req.body;

  if (!email || !password || !name) {
    res.status(400);
    throw new Error('Name, email, and password are required');
  }

  const existingRes = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  if (existingRes.rows && existingRes.rows.length > 0) {
    res.status(409);
    throw new Error('User with this email already exists');
  }

  const userId = uuidv4();
  const ownerId = uuidv4();
  const hashedPassword = await bcrypt.hash(password, 10);
  const now = new Date();

  // 1. Insert into users table
  const userRes = await query(
    `INSERT INTO users (id, name, email, password_hash, role, phone, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, name, email, role, phone, status, avatar_url, created_at, updated_at`,
    [userId, name, email.toLowerCase(), hashedPassword, 'OWNER', phone || '', 'ACTIVE', now, now]
  );

  // 2. Insert into owners table
  const ownerRes = await query(
    `INSERT INTO owners (id, user_id, company_name, address, city, state, country, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, user_id, company_name, address, city, state, country, created_at`,
    [ownerId, userId, company_name || 'My Company', address || '', city || '', state || '', country || '', now]
  );

  res.status(201).json({
    success: true,
    data: {
      user: userRes.rows[0],
      owner: ownerRes.rows[0]
    }
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  const userRes = await query(
    'SELECT id, name, email, password_hash, role, phone, status, avatar_url, created_at, updated_at FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  );

  if (!userRes.rows || userRes.rows.length === 0) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const user = userRes.rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  delete user.password_hash;

  const access_token = generateToken(user.id, user.role);
  const refresh_token = generateRefreshToken(user.id);

  res.json({
    success: true,
    token: access_token,
    access_token,
    user,
    data: {
      token: access_token,
      access_token,
      refresh_token,
      expires_in: 3600,
      user
    }
  });
});

export const me = asyncHandler(async (req, res) => {
  if (!req.user) {
    res.status(401);
    throw new Error('Not authenticated');
  }
  res.json({
    ...req.user,
    user: req.user
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.json({ success: true });
});
