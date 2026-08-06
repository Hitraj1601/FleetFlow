import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createFuelLog = asyncHandler(async (req, res) => {
  const { vehicle_id, trip_id, liters, price_per_liter, cost, odometer, fuel_station } = req.body;

  if (!vehicle_id || liters === undefined || cost === undefined) {
    res.status(400);
    throw new Error('vehicle_id, liters, and cost are required');
  }

  const id = uuidv4();
  const now = new Date();
  const price = price_per_liter !== undefined ? Number(price_per_liter) : (liters > 0 ? Number(cost) / Number(liters) : 0);

  const result = await query(
    `INSERT INTO fuel_logs (id, vehicle_id, trip_id, liters, price_per_liter, cost, odometer, fuel_station, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, vehicle_id, trip_id, liters, price_per_liter, cost, odometer, fuel_station, created_at`,
    [
      id,
      vehicle_id,
      trip_id || null,
      Number(liters),
      price,
      Number(cost),
      odometer !== undefined ? Number(odometer) : 0,
      fuel_station || '',
      now
    ]
  );

  if (odometer) {
    await query('UPDATE vehicles SET odometer = GREATEST(odometer, $1) WHERE id = $2', [Number(odometer), vehicle_id]);
  }

  res.status(201).json(result.rows[0]);
});

export const getFuelLogs = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  let whereClauses = [];
  let params = [];

  if (req.query.vehicle_id) {
    params.push(req.query.vehicle_id);
    whereClauses.push(`vehicle_id = $${params.length}`);
  }
  if (req.query.trip_id) {
    params.push(req.query.trip_id);
    whereClauses.push(`trip_id = $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const result = await query(
    `SELECT id, vehicle_id, trip_id, liters, price_per_liter, cost, odometer, fuel_station, created_at
     FROM fuel_logs ${whereSql} ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  res.json(result.rows);
});

export const getFuelLogById = asyncHandler(async (req, res) => {
  const { fuel_id } = req.params;
  const result = await query('SELECT * FROM fuel_logs WHERE id = $1', [fuel_id]);

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Fuel log not found');
  }

  res.json(result.rows[0]);
});

export const updateFuelLog = asyncHandler(async (req, res) => {
  const { fuel_id } = req.params;
  const currentRes = await query('SELECT * FROM fuel_logs WHERE id = $1', [fuel_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Fuel log not found');
  }

  const f = currentRes.rows[0];
  const { liters, price_per_liter, cost, odometer, fuel_station } = req.body;

  const newLiters = liters !== undefined ? Number(liters) : f.liters;
  const newCost = cost !== undefined ? Number(cost) : f.cost;
  const newPrice = price_per_liter !== undefined ? Number(price_per_liter) : (newLiters > 0 ? newCost / newLiters : f.price_per_liter);

  const result = await query(
    `UPDATE fuel_logs
     SET liters = $1, price_per_liter = $2, cost = $3, odometer = $4, fuel_station = $5
     WHERE id = $6
     RETURNING id, vehicle_id, trip_id, liters, price_per_liter, cost, odometer, fuel_station, created_at`,
    [
      newLiters,
      newPrice,
      newCost,
      odometer !== undefined ? Number(odometer) : f.odometer,
      fuel_station !== undefined ? fuel_station : f.fuel_station,
      fuel_id
    ]
  );

  res.json(result.rows[0]);
});

export const deleteFuelLog = asyncHandler(async (req, res) => {
  const { fuel_id } = req.params;
  const result = await query('DELETE FROM fuel_logs WHERE id = $1 RETURNING id', [fuel_id]);

  if (!result.rows || result.rowCount === 0) {
    res.status(404);
    throw new Error('Fuel log not found');
  }

  res.json({ success: true, message: 'Fuel log deleted successfully' });
});

export const getFuelSummary = asyncHandler(async (req, res) => {
  const { vehicle_id } = req.query;
  let whereSql = '';
  let params = [];

  if (vehicle_id) {
    params.push(vehicle_id);
    whereSql = 'WHERE vehicle_id = $1';
  }

  const result = await query(
    `SELECT COUNT(*) as count, COALESCE(SUM(liters), 0) as total_liters, COALESCE(SUM(cost), 0) as total_cost FROM fuel_logs ${whereSql}`,
    params
  );

  const row = result.rows[0] || {};
  const totalLiters = Number(row.total_liters || 0);
  const totalCost = Number(row.total_cost || 0);
  const avgPrice = totalLiters > 0 ? totalCost / totalLiters : 0;

  res.json({
    total_logs: Number(row.count || 0),
    total_liters: Math.round(totalLiters * 100) / 100,
    total_cost: Math.round(totalCost * 100) / 100,
    average_cost_per_liter: Math.round(avgPrice * 100) / 100
  });
});
