import express from 'express';
import {
  saveGPSLogsBatch,
  getGPSLogsForTrip,
  getLatestGPSForVehicle
} from '../controllers/gpsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/logs', saveGPSLogsBatch);
router.post('/update', saveGPSLogsBatch);
router.get('/trip/:trip_id', protect, getGPSLogsForTrip);
router.get('/latest/:vehicle_id', protect, getLatestGPSForVehicle);
router.get('/history/:vehicle_id', protect, getGPSLogsForTrip);

export default router;
