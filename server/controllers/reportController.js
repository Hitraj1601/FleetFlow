import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getSummaryReport = asyncHandler(async (req, res) => {
  const { owner_id } = req.query;
  const filterSql = owner_id ? 'WHERE owner_id = $1' : '';
  const params = owner_id ? [owner_id] : [];

  const vehRes = await query(`SELECT COUNT(*) FROM vehicles ${filterSql}`, params);
  const drvRes = await query(`SELECT COUNT(*) FROM driver ${filterSql}`, params);
  const tripRes = await query(`SELECT COUNT(*) as count, COALESCE(SUM(distance), 0) as total_distance, COALESCE(SUM(trip_cost), 0) as total_cost FROM trips ${filterSql}`, params);
  const fuelRes = await query(`SELECT COALESCE(SUM(cost), 0) as total_fuel_cost, COALESCE(SUM(liters), 0) as total_liters FROM fuel_logs`, []);

  res.json({
    success: true,
    data: {
      total_vehicles: Number(vehRes.rows[0]?.count || 0),
      total_drivers: Number(drvRes.rows[0]?.count || 0),
      total_trips: Number(tripRes.rows[0]?.count || 0),
      total_distance_km: Math.round(Number(tripRes.rows[0]?.total_distance || 0) * 100) / 100,
      total_trip_cost: Math.round(Number(tripRes.rows[0]?.total_cost || 0) * 100) / 100,
      total_fuel_cost: Math.round(Number(fuelRes.rows[0]?.total_fuel_cost || 0) * 100) / 100,
      total_fuel_liters: Math.round(Number(fuelRes.rows[0]?.total_liters || 0) * 100) / 100
    }
  });
});

export const getFuelReport = asyncHandler(async (req, res) => {
  const result = await query('SELECT * FROM fuel_logs ORDER BY created_at DESC');
  res.json({ success: true, data: result.rows });
});

export const getDriverReport = asyncHandler(async (req, res) => {
  const { owner_id } = req.query;
  const filterSql = owner_id ? 'WHERE owner_id = $1' : '';
  const params = owner_id ? [owner_id] : [];

  const result = await query(`SELECT * FROM driver ${filterSql}`, params);
  res.json({ success: true, data: result.rows });
});

export const getVehicleReport = asyncHandler(async (req, res) => {
  const { owner_id } = req.query;
  const filterSql = owner_id ? 'WHERE owner_id = $1' : '';
  const params = owner_id ? [owner_id] : [];

  const result = await query(`SELECT * FROM vehicles ${filterSql}`, params);
  res.json({ success: true, data: result.rows });
});
