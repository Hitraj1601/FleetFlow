import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getFileUrl } from '../utils/upload.js';

export const createDriver = asyncHandler(async (req, res) => {
  const { user_id, owner_id, contact, license_number, license_expiry, dob, joining_date, salary, status } = req.body;

  if (!license_number || (!contact && !req.body.name)) {
    res.status(400);
    throw new Error('Contact and license_number are required');
  }

  const id = uuidv4();
  const now = new Date();
  const docs = JSON.stringify({});

  const result = await query(
    `INSERT INTO driver (id, user_id, owner_id, contact, license_number, license_expiry, dob, joining_date, salary, status, documents, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id, user_id, owner_id, contact, license_number, license_expiry, dob, joining_date, salary, status, documents, created_at`,
    [
      id,
      user_id || null,
      owner_id || null,
      contact || '9999999999',
      license_number,
      license_expiry || '2028-01-01',
      dob || '',
      joining_date || '',
      salary !== undefined ? Number(salary) : 0,
      status || 'ACTIVE',
      docs,
      now
    ]
  );

  res.status(201).json(result.rows[0]);
});

export const getDrivers = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  let whereClauses = [];
  let params = [];

  if (req.query.owner_id) {
    params.push(req.query.owner_id);
    whereClauses.push(`owner_id = $${params.length}`);
  }
  if (req.query.status) {
    params.push(req.query.status);
    whereClauses.push(`status = $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const countRes = await query(`SELECT COUNT(*) FROM driver ${whereSql}`, params);
  const total = Number(countRes.rows[0]?.count || 0);

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const dataRes = await query(
    `SELECT id, user_id, owner_id, contact, license_number, license_expiry, dob, joining_date, salary, status, documents, created_at
     FROM driver ${whereSql} ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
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

export const getDriverById = asyncHandler(async (req, res) => {
  const { driver_id } = req.params;
  const result = await query('SELECT * FROM driver WHERE id = $1', [driver_id]);

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Driver not found');
  }

  res.json(result.rows[0]);
});

export const updateDriver = asyncHandler(async (req, res) => {
  const { driver_id } = req.params;
  const currentRes = await query('SELECT * FROM driver WHERE id = $1', [driver_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Driver not found');
  }

  const d = currentRes.rows[0];
  const { contact, license_number, license_expiry, salary, status } = req.body;

  const result = await query(
    `UPDATE driver
     SET contact = $1, license_number = $2, license_expiry = $3, salary = $4, status = $5
     WHERE id = $6
     RETURNING id, user_id, owner_id, contact, license_number, license_expiry, dob, joining_date, salary, status, documents, created_at`,
    [
      contact !== undefined ? contact : d.contact,
      license_number !== undefined ? license_number : d.license_number,
      license_expiry !== undefined ? license_expiry : d.license_expiry,
      salary !== undefined ? Number(salary) : d.salary,
      status !== undefined ? status : d.status,
      driver_id
    ]
  );

  res.json(result.rows[0]);
});

export const uploadDriverDocuments = asyncHandler(async (req, res) => {
  const { driver_id } = req.params;
  const currentRes = await query('SELECT documents FROM driver WHERE id = $1', [driver_id]);

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Driver not found');
  }

  let docs = typeof currentRes.rows[0].documents === 'string'
    ? JSON.parse(currentRes.rows[0].documents || '{}')
    : (currentRes.rows[0].documents || {});

  if (req.files) {
    if (req.files.license_photo && req.files.license_photo[0]) {
      docs.license_photo = getFileUrl(req, req.files.license_photo[0].filename, 'driver-documents');
    }
    if (req.files.address_proof && req.files.address_proof[0]) {
      docs.address_proof = getFileUrl(req, req.files.address_proof[0].filename, 'driver-documents');
    }
  }

  await query('UPDATE driver SET documents = $1 WHERE id = $2', [JSON.stringify(docs), driver_id]);

  res.json({ documents: docs });
});
