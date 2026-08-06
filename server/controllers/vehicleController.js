import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getFileUrl } from '../utils/upload.js';

export const createVehicle = asyncHandler(async (req, res) => {
  const {
    owner_id,
    registration_number,
    licensePlate,
    vehicle_type,
    type,
    brand,
    model,
    purchase_date,
    fuel_type,
    tank_capacity,
    estimated_curr_mileage
  } = req.body;

  const regNum = registration_number || licensePlate;
  if (!regNum || !model) {
    res.status(400);
    throw new Error('Registration number and model are required');
  }

  const existingRes = await query('SELECT id FROM vehicles WHERE UPPER(registration_number) = UPPER($1)', [regNum]);
  if (existingRes.rows && existingRes.rows.length > 0) {
    res.status(409);
    throw new Error('Vehicle with this registration number already exists');
  }

  const id = uuidv4();
  const now = new Date();

  const result = await query(
    `INSERT INTO vehicles (id, owner_id, registration_number, vehicle_type, brand, model, purchase_date, fuel_type, tank_capacity, estimated_curr_mileage, status, documents, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING id, owner_id, registration_number, vehicle_type, brand, model, purchase_date, fuel_type, tank_capacity, estimated_curr_mileage, status, documents, created_at`,
    [
      id,
      owner_id || null,
      regNum.toUpperCase(),
      vehicle_type || type || 'Truck',
      brand || '',
      model,
      purchase_date || '',
      fuel_type || 'Diesel',
      tank_capacity !== undefined ? Number(tank_capacity) : 0,
      estimated_curr_mileage !== undefined ? Number(estimated_curr_mileage) : 0,
      'ACTIVE',
      JSON.stringify({}),
      now
    ]
  );

  res.status(201).json(result.rows[0]);
});

export const getVehicles = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  let whereClauses = [];
  let params = [];

  if (req.query.owner_id) {
    params.push(req.query.owner_id);
    whereClauses.push(`owner_id = $${params.length}`);
  }
  if (req.query.vehicle_type) {
    params.push(req.query.vehicle_type);
    whereClauses.push(`vehicle_type = $${params.length}`);
  }
  if (req.query.status) {
    params.push(req.query.status);
    whereClauses.push(`status = $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const countRes = await query(`SELECT COUNT(*) FROM vehicles ${whereSql}`, params);
  const total = Number(countRes.rows[0]?.count || 0);

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const dataRes = await query(
    `SELECT id, owner_id, registration_number, vehicle_type, brand, model, purchase_date, fuel_type, tank_capacity, estimated_curr_mileage, odometer, status, documents, created_at
     FROM vehicles ${whereSql} ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  res.json({
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
    data: dataRes.rows
  });
});

export const getVehicleById = asyncHandler(async (req, res) => {
  const { vehicle_id } = req.params;
  const result = await query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Vehicle not found');
  }

  res.json(result.rows[0]);
});

export const updateVehicle = asyncHandler(async (req, res) => {
  const { vehicle_id } = req.params;
  const currentRes = await query('SELECT * FROM vehicles WHERE id = $1', [vehicle_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Vehicle not found');
  }

  const v = currentRes.rows[0];
  const {
    registration_number,
    vehicle_type,
    brand,
    model,
    purchase_date,
    fuel_type,
    tank_capacity,
    estimated_curr_mileage,
    status
  } = req.body;

  const result = await query(
    `UPDATE vehicles
     SET registration_number = $1, vehicle_type = $2, brand = $3, model = $4, purchase_date = $5, fuel_type = $6, tank_capacity = $7, estimated_curr_mileage = $8, status = $9
     WHERE id = $10
     RETURNING id, owner_id, registration_number, vehicle_type, brand, model, purchase_date, fuel_type, tank_capacity, estimated_curr_mileage, status, documents, created_at`,
    [
      registration_number !== undefined ? registration_number.toUpperCase() : v.registration_number,
      vehicle_type !== undefined ? vehicle_type : v.vehicle_type,
      brand !== undefined ? brand : v.brand,
      model !== undefined ? model : v.model,
      purchase_date !== undefined ? purchase_date : v.purchase_date,
      fuel_type !== undefined ? fuel_type : v.fuel_type,
      tank_capacity !== undefined ? Number(tank_capacity) : v.tank_capacity,
      estimated_curr_mileage !== undefined ? Number(estimated_curr_mileage) : v.estimated_curr_mileage,
      status !== undefined ? status : v.status,
      vehicle_id
    ]
  );

  res.json(result.rows[0]);
});

export const uploadVehicleDocuments = asyncHandler(async (req, res) => {
  const { vehicle_id } = req.params;
  const currentRes = await query('SELECT documents FROM vehicles WHERE id = $1', [vehicle_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Vehicle not found');
  }

  let docs = typeof currentRes.rows[0].documents === 'string'
    ? JSON.parse(currentRes.rows[0].documents || '{}')
    : (currentRes.rows[0].documents || {});

  if (req.files) {
    if (req.files.insurance && req.files.insurance[0]) {
      docs.insurance = getFileUrl(req, req.files.insurance[0].filename, 'vehicle-documents');
    }
    if (req.files.puc && req.files.puc[0]) {
      docs.puc = getFileUrl(req, req.files.puc[0].filename, 'vehicle-documents');
    }
    if (req.files.rc_book && req.files.rc_book[0]) {
      docs.rc_book = getFileUrl(req, req.files.rc_book[0].filename, 'vehicle-documents');
    }
    if (req.files.vehicle_photo && req.files.vehicle_photo[0]) {
      docs.vehicle_photo = getFileUrl(req, req.files.vehicle_photo[0].filename, 'vehicle-documents');
    }
  }

  await query('UPDATE vehicles SET documents = $1 WHERE id = $2', [JSON.stringify(docs), vehicle_id]);

  res.json({ documents: docs });
});
