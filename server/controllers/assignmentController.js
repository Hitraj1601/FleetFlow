import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createAssignment = asyncHandler(async (req, res) => {
  const { driver_id, vehicle_id, assigned_from, assigned_to } = req.body;

  if (!driver_id || !vehicle_id) {
    res.status(400);
    throw new Error('driver_id and vehicle_id are required');
  }

  const id = uuidv4();
  const fromDate = assigned_from ? new Date(assigned_from) : new Date();
  const toDate = assigned_to ? new Date(assigned_to) : null;

  const result = await query(
    `INSERT INTO driver_vehicle (id, driver_id, vehicle_id, assigned_from, assigned_to)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, driver_id, vehicle_id, assigned_from, assigned_to`,
    [id, driver_id, vehicle_id, fromDate, toDate]
  );

  res.status(201).json(result.rows[0]);
});

export const getAssignments = asyncHandler(async (req, res) => {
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

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const result = await query(
    `SELECT id, driver_id, vehicle_id, assigned_from, assigned_to
     FROM driver_vehicle ${whereSql} ORDER BY assigned_from DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params
  );

  res.json(result.rows);
});

export const getAssignmentById = asyncHandler(async (req, res) => {
  const { assignment_id } = req.params;
  const result = await query('SELECT id, driver_id, vehicle_id, assigned_from, assigned_to FROM driver_vehicle WHERE id = $1', [assignment_id]);

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Assignment not found');
  }

  res.json(result.rows[0]);
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const { assignment_id } = req.params;
  const { assigned_to } = req.body;

  const toDate = assigned_to ? new Date(assigned_to) : null;

  const result = await query(
    `UPDATE driver_vehicle SET assigned_to = $1 WHERE id = $2 RETURNING id, driver_id, vehicle_id, assigned_from, assigned_to`,
    [toDate, assignment_id]
  );

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Assignment not found');
  }

  res.json(result.rows[0]);
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const { assignment_id } = req.params;
  const result = await query('DELETE FROM driver_vehicle WHERE id = $1 RETURNING id', [assignment_id]);

  if (!result.rows || result.rowCount === 0) {
    res.status(404);
    throw new Error('Assignment not found');
  }

  res.json({ success: true, message: 'Assignment deleted successfully' });
});
