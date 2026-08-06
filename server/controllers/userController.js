import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getFileUrl } from '../utils/upload.js';

export const getProfile = asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT id, name, email, role, phone, status, avatar_url, created_at, updated_at FROM users WHERE id = $1',
    [req.user.id]
  );
  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('User not found');
  }
  res.json(result.rows[0]);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const now = new Date();

  const currentRes = await query('SELECT name, phone FROM users WHERE id = $1', [req.user.id]);
  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('User not found');
  }

  const updatedName = name !== undefined ? name : currentRes.rows[0].name;
  const updatedPhone = phone !== undefined ? phone : currentRes.rows[0].phone;

  const result = await query(
    `UPDATE users
     SET name = $1, phone = $2, updated_at = $3
     WHERE id = $4
     RETURNING id, name, email, role, phone, status, avatar_url, created_at, updated_at`,
    [updatedName, updatedPhone, now, req.user.id]
  );

  res.json(result.rows[0]);
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No avatar file uploaded');
  }

  const avatar_url = getFileUrl(req, req.file.filename, 'profile-images');
  const now = new Date();

  await query('UPDATE users SET avatar_url = $1, updated_at = $2 WHERE id = $3', [avatar_url, now, req.user.id]);

  res.json({ avatar_url });
});
