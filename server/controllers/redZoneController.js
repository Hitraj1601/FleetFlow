import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createRedZone = asyncHandler(async (req, res) => {
  const { owner_id, name, latitude, longitude, radius_meters, radius, alert_email, polygon } = req.body;

  if (!name || latitude === undefined || longitude === undefined) {
    res.status(400);
    throw new Error('Name, latitude, and longitude are required');
  }

  const id = uuidv4();
  const rad = radius !== undefined ? Number(radius) : (radius_meters !== undefined ? Number(radius_meters) : 500);

  const result = await query(
    `INSERT INTO geofence (id, owner_id, name, polygon, latitude, longitude, radius, alert_email, is_active, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id, owner_id, name, polygon, latitude, longitude, radius, alert_email, is_active, created_at`,
    [
      id,
      owner_id || req.user?.id || 'default_owner',
      name,
      polygon || '',
      Number(latitude),
      Number(longitude),
      rad,
      alert_email || req.user?.email || '',
      true,
      new Date()
    ]
  );

  res.status(201).json(result.rows[0]);
});

export const getRedZones = asyncHandler(async (req, res) => {
  let whereSql = 'WHERE is_active = TRUE';
  let params = [];

  if (req.query.owner_id) {
    params.push(req.query.owner_id);
    whereSql += ' AND owner_id = $1';
  }

  const result = await query(`SELECT id, owner_id, name, polygon, latitude, longitude, radius, alert_email, is_active, created_at FROM geofence ${whereSql} ORDER BY created_at DESC`, params);

  res.json(result.rows);
});

export const deleteRedZone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query('UPDATE geofence SET is_active = FALSE WHERE id = $1 RETURNING id', [id]);

  if (!result.rows || result.rowCount === 0) {
    res.status(404);
    throw new Error('Red Zone / Geofence not found');
  }

  res.json({ success: true, message: 'Geofence deactivated successfully' });
});
