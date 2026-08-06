import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/postgres.js';
import asyncHandler from '../utils/asyncHandler.js';
import { calculateHaversineDistance } from '../utils/distanceCalculator.js';
import { sendEmail } from '../utils/mailer.js';

export const saveGPSLogsBatch = asyncHandler(async (req, res) => {
  const logs = Array.isArray(req.body) ? req.body : [req.body];

  if (!logs.length) {
    res.status(400);
    throw new Error('GPS log payload cannot be empty');
  }

  let count = 0;

  for (const logItem of logs) {
    const { trip_id, vehicle_id, latitude, longitude, speed, heading, accuracy, recorded_at } = logItem;
    if (latitude === undefined || longitude === undefined) continue;

    const id = uuidv4();
    const recAt = recorded_at ? new Date(recorded_at) : new Date();

    await query(
      `INSERT INTO gps_logs (id, trip_id, vehicle_id, latitude, longitude, speed, heading, accuracy, recorded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        trip_id || null,
        vehicle_id || null,
        Number(latitude),
        Number(longitude),
        speed !== undefined ? Number(speed) : 0,
        heading !== undefined ? Number(heading) : 0,
        accuracy !== undefined ? Number(accuracy) : 0,
        recAt
      ]
    );

    count++;

    // Geofence check
    if (vehicle_id) {
      const vRes = await query('SELECT owner_id, registration_number FROM vehicles WHERE id = $1', [vehicle_id]);
      if (vRes.rows && vRes.rows.length > 0 && vRes.rows[0].owner_id) {
        const ownerId = vRes.rows[0].owner_id;
        const regNum = vRes.rows[0].registration_number;

        const gfRes = await query('SELECT id, name, latitude, longitude, radius, alert_email FROM geofence WHERE owner_id = $1 AND is_active = TRUE', [ownerId]);
        if (gfRes.rows) {
          for (const gf of gfRes.rows) {
            const distKm = calculateHaversineDistance(Number(latitude), Number(longitude), Number(gf.latitude), Number(gf.longitude));
            if (distKm * 1000 <= Number(gf.radius)) {
              // Log geofence breach alert
              const logId = uuidv4();
              await query(
                `INSERT INTO geofence_logs (id, vehicle_id, trip_id, geofence_id, alert_type, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [logId, vehicle_id, trip_id || null, gf.id, 'ENTER', new Date()]
              );

              if (gf.alert_email) {
                await sendEmail({
                  to: gf.alert_email,
                  subject: `🚨 RED ZONE ALERT: Vehicle ${regNum}`,
                  text: `Vehicle ${regNum} entered Red Zone "${gf.name}" at coordinates (${latitude}, ${longitude}).`
                });
              }
            }
          }
        }
      }
    }
  }

  res.status(201).json({
    success: true,
    records_saved: count
  });
});

export const getGPSLogsForTrip = asyncHandler(async (req, res) => {
  const { trip_id } = req.params;
  const result = await query(
    'SELECT id, trip_id, vehicle_id, latitude, longitude, speed, heading, accuracy, recorded_at FROM gps_logs WHERE trip_id = $1 ORDER BY recorded_at ASC',
    [trip_id]
  );

  res.json(result.rows);
});

export const getLatestGPSForVehicle = asyncHandler(async (req, res) => {
  const { vehicle_id } = req.params;
  const result = await query(
    'SELECT id, trip_id, vehicle_id, latitude, longitude, speed, heading, accuracy, recorded_at FROM gps_logs WHERE vehicle_id = $1 ORDER BY recorded_at DESC LIMIT 1',
    [vehicle_id]
  );

  if (!result.rows || result.rows.length === 0) {
    res.status(404);
    throw new Error('No GPS logs found for this vehicle');
  }

  res.json(result.rows[0]);
});
