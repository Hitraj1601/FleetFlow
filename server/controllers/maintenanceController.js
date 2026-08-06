import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getFileUrl } from '../utils/upload.js';

export const createMaintenanceLog = asyncHandler(async (req, res) => {
  const { vehicle_id, service_date, next_service, cost, remarks, service_center } = req.body;

  if (!vehicle_id || !service_date || cost === undefined) {
    res.status(400);
    throw new Error('vehicle_id, service_date, and cost are required');
  }

  const id = uuidv4();
  const now = new Date();

  const result = await query(
    `INSERT INTO maintenance (id, vehicle_id, service_date, next_service, cost, remarks, service_center, invoice_url, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, vehicle_id, service_date, next_service, cost, remarks, service_center, invoice_url, created_at`,
    [
      id,
      vehicle_id,
      service_date,
      next_service || '',
      Number(cost),
      remarks || '',
      service_center || '',
      '',
      now
    ]
  );

  res.status(201).json(result.rows[0]);
});

export const getMaintenanceLogs = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  let whereClauses = [];
  let params = [];

  if (req.query.vehicle_id) {
    params.push(req.query.vehicle_id);
    whereClauses.push(`vehicle_id = $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const result = await query(
    `SELECT id, vehicle_id, service_date, next_service, cost, remarks, service_center, invoice_url, created_at
     FROM maintenance ${whereSql} ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  res.json(result.rows);
});

export const getMaintenanceById = asyncHandler(async (req, res) => {
  const { maintenance_id } = req.params;
  const result = await query('SELECT * FROM maintenance WHERE id = $1', [maintenance_id]);

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Maintenance record not found');
  }

  res.json(result.rows[0]);
});

export const updateMaintenanceLog = asyncHandler(async (req, res) => {
  const { maintenance_id } = req.params;
  const currentRes = await query('SELECT * FROM maintenance WHERE id = $1', [maintenance_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Maintenance record not found');
  }

  const m = currentRes.rows[0];
  const { service_date, next_service, cost, remarks, service_center } = req.body;

  const result = await query(
    `UPDATE maintenance
     SET service_date = $1, next_service = $2, cost = $3, remarks = $4, service_center = $5
     WHERE id = $6
     RETURNING id, vehicle_id, service_date, next_service, cost, remarks, service_center, invoice_url, created_at`,
    [
      service_date !== undefined ? service_date : m.service_date,
      next_service !== undefined ? next_service : m.next_service,
      cost !== undefined ? Number(cost) : m.cost,
      remarks !== undefined ? remarks : m.remarks,
      service_center !== undefined ? service_center : m.service_center,
      maintenance_id
    ]
  );

  res.json(result.rows[0]);
});

export const deleteMaintenanceLog = asyncHandler(async (req, res) => {
  const { maintenance_id } = req.params;
  const result = await query('DELETE FROM maintenance WHERE id = $1 RETURNING id', [maintenance_id]);

  if (!result.rows || result.rowCount === 0) {
    res.status(404);
    throw new Error('Maintenance record not found');
  }

  res.json({ success: true, message: 'Maintenance record deleted successfully' });
});

export const uploadMaintenanceInvoice = asyncHandler(async (req, res) => {
  const { maintenance_id } = req.params;
  const currentRes = await query('SELECT id FROM maintenance WHERE id = $1', [maintenance_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Maintenance record not found');
  }

  if (!req.file) {
    res.status(400);
    throw new Error('No invoice_file uploaded');
  }

  const invoice_url = getFileUrl(req, req.file.filename, 'maintenance-files');
  await query('UPDATE maintenance SET invoice_url = $1 WHERE id = $2', [invoice_url, maintenance_id]);

  res.json({ invoice_url });
});
