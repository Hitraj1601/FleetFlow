import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getSystemStats = asyncHandler(async (req, res) => {
  const usersRes = await query('SELECT COUNT(*) FROM users');
  const ownersRes = await query('SELECT COUNT(*) FROM owners WHERE is_deleted = FALSE');
  const vehRes = await query('SELECT COUNT(*) FROM vehicles');
  const drvRes = await query('SELECT COUNT(*) FROM driver');
  const tripsRes = await query('SELECT COUNT(*) FROM trips');

  res.json({
    success: true,
    data: {
      total_users: Number(usersRes.rows[0]?.count || 0),
      total_owners: Number(ownersRes.rows[0]?.count || 0),
      total_vehicles: Number(vehRes.rows[0]?.count || 0),
      total_drivers: Number(drvRes.rows[0]?.count || 0),
      total_trips: Number(tripsRes.rows[0]?.count || 0)
    }
  });
});

export const getAllOwners = asyncHandler(async (req, res) => {
  const ownersRes = await query('SELECT * FROM owners WHERE is_deleted = FALSE ORDER BY created_at DESC');
  res.json({
    success: true,
    data: ownersRes.rows
  });
});
