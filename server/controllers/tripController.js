import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { calculateTripDistanceAndDuration } from '../utils/distanceCalculator.js';

export const createTrip = asyncHandler(async (req, res) => {
  const {
    driver_id,
    vehicle_id,
    owner_id,
    start_time,
    start_lat,
    start_lng,
    weight_of_goods,
    status
  } = req.body;

  if (!driver_id || !vehicle_id) {
    res.status(400);
    throw new Error('driver_id and vehicle_id are required');
  }

  const id = uuidv4();
  const startTime = start_time ? new Date(start_time) : new Date();

  const result = await query(
    `INSERT INTO trips (id, driver_id, vehicle_id, owner_id, start_time, start_lat, start_lng, weight_of_goods, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, driver_id, vehicle_id, owner_id, start_time, end_time, start_lat, start_lng, end_lat, end_lng, distance, duration, avg_speed, weight_of_goods, fuel_cost, trip_cost, status, created_at`,
    [
      id,
      driver_id,
      vehicle_id,
      owner_id || null,
      startTime,
      start_lat !== undefined ? Number(start_lat) : 0,
      start_lng !== undefined ? Number(start_lng) : 0,
      weight_of_goods !== undefined ? Number(weight_of_goods) : 0,
      status || 'STARTED'
    ]
  );

  res.status(201).json(result.rows[0]);
});

export const startTrip = asyncHandler(async (req, res) => {
  const { trip_id } = req.params;
  const { start_time, start_lat, start_lng } = req.body;
  const startTime = start_time ? new Date(start_time) : new Date();

  const result = await query(
    `UPDATE trips
     SET start_time = $1, start_lat = $2, start_lng = $3, status = 'STARTED'
     WHERE id = $4
     RETURNING *`,
    [startTime, start_lat !== undefined ? Number(start_lat) : 0, start_lng !== undefined ? Number(start_lng) : 0, trip_id]
  );

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Trip not found');
  }

  res.json(result.rows[0]);
});

export const endTrip = asyncHandler(async (req, res) => {
  const { trip_id } = req.params;
  const { end_time, end_lat, end_lng, distance, duration, avg_speed, status } = req.body;
  const endTime = end_time ? new Date(end_time) : new Date();

  const result = await query(
    `UPDATE trips
     SET end_time = $1, end_lat = $2, end_lng = $3, distance = $4, duration = $5, avg_speed = $6, status = $7
     WHERE id = $8
     RETURNING *`,
    [
      endTime,
      end_lat !== undefined ? Number(end_lat) : 0,
      end_lng !== undefined ? Number(end_lng) : 0,
      distance !== undefined ? Number(distance) : 0,
      duration !== undefined ? Number(duration) : 0,
      avg_speed !== undefined ? Number(avg_speed) : 0,
      status || 'COMPLETED',
      trip_id
    ]
  );

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Trip not found');
  }

  res.json(result.rows[0]);
});

export const getTrips = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  let whereClauses = [];
  let params = [];

  if (req.query.driver_id) {
    params.push(req.query.driver_id);
    whereClauses.push(`driver_id = $${params.length}`);
  }
  if (req.query.vehicle_id) {
    params.push(req.query.vehicle_id);
    whereClauses.push(`vehicle_id = $${params.length}`);
  }
  if (req.query.owner_id) {
    params.push(req.query.owner_id);
    whereClauses.push(`owner_id = $${params.length}`);
  }
  if (req.query.status) {
    params.push(req.query.status);
    whereClauses.push(`status = $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const result = await query(
    `SELECT * FROM trips ${whereSql} ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  res.json(result.rows);
});

export const getTripById = asyncHandler(async (req, res) => {
  const { trip_id } = req.params;
  const result = await query('SELECT * FROM trips WHERE id = $1', [trip_id]);

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Trip not found');
  }

  res.json(result.rows[0]);
});

export const updateTrip = asyncHandler(async (req, res) => {
  const { trip_id } = req.params;
  const { status, weight_of_goods, distance, duration, avg_speed } = req.body;

  const currentRes = await query('SELECT * FROM trips WHERE id = $1', [trip_id]);
  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Trip not found');
  }

  const t = currentRes.rows[0];

  const result = await query(
    `UPDATE trips
     SET status = $1, weight_of_goods = $2, distance = $3, duration = $4, avg_speed = $5
     WHERE id = $6
     RETURNING *`,
    [
      status !== undefined ? status : t.status,
      weight_of_goods !== undefined ? Number(weight_of_goods) : t.weight_of_goods,
      distance !== undefined ? Number(distance) : t.distance,
      duration !== undefined ? Number(duration) : t.duration,
      avg_speed !== undefined ? Number(avg_speed) : t.avg_speed,
      trip_id
    ]
  );

  res.json(result.rows[0]);
});

export const calculateRoute = asyncHandler(async (req, res) => {
  const { start_location, end_location, vehicle_id } = req.body;

  if (!start_location || !end_location) {
    res.status(400);
    throw new Error('start_location and end_location are required');
  }

  const { distance, duration } = await calculateTripDistanceAndDuration(start_location, end_location);

  let estimated_fuel_liters = 0;
  let estimated_fuel_cost = 0;

  if (vehicle_id) {
    const vRes = await query('SELECT estimated_curr_mileage FROM vehicles WHERE id = $1', [vehicle_id]);
    if (vRes.rows && vRes.rows[0] && vRes.rows[0].estimated_curr_mileage > 0) {
      estimated_fuel_liters = Math.round((distance / vRes.rows[0].estimated_curr_mileage) * 100) / 100;
      estimated_fuel_cost = Math.round(estimated_fuel_liters * 95);
    }
  }

  res.json({
    distance_km: distance,
    estimated_duration_mins: duration,
    estimated_fuel_liters,
    estimated_fuel_cost,
    trip_cost: estimated_fuel_cost + 1500
  });
});
