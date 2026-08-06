import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getOwnerById = asyncHandler(async (req, res) => {
  const { owner_id } = req.params;
  const result = await query(
    'SELECT id, user_id, company_name, address, city, state, country, created_at FROM owners WHERE id = $1 AND is_deleted = FALSE',
    [owner_id]
  );

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Owner not found');
  }

  res.json(result.rows[0]);
});

export const updateOwner = asyncHandler(async (req, res) => {
  const { owner_id } = req.params;
  const currentRes = await query(
    'SELECT id, company_name, address, city, state, country FROM owners WHERE id = $1 AND is_deleted = FALSE',
    [owner_id]
  );

  if (!currentRes.rows || currentRes.rows.length === 0) {
    res.status(404);
    throw new Error('Owner not found');
  }

  const owner = currentRes.rows[0];
  const { company_name, address, city, state, country } = req.body;

  const newCompany = company_name !== undefined ? company_name : owner.company_name;
  const newAddress = address !== undefined ? address : owner.address;
  const newCity = city !== undefined ? city : owner.city;
  const newState = state !== undefined ? state : owner.state;
  const newCountry = country !== undefined ? country : owner.country;

  const updatedRes = await query(
    `UPDATE owners
     SET company_name = $1, address = $2, city = $3, state = $4, country = $5
     WHERE id = $6
     RETURNING id, user_id, company_name, address, city, state, country, created_at`,
    [newCompany, newAddress, newCity, newState, newCountry, owner_id]
  );

  res.json(updatedRes.rows[0]);
});

export const deleteOwner = asyncHandler(async (req, res) => {
  const { owner_id } = req.params;
  const result = await query(
    'UPDATE owners SET is_deleted = TRUE WHERE id = $1 AND is_deleted = FALSE RETURNING id',
    [owner_id]
  );

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('Owner not found');
  }

  res.json({ success: true, message: 'Owner soft deleted successfully' });
});
