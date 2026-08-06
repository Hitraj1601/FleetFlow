import express from 'express';
import {
  getSummaryReport,
  getFuelReport,
  getDriverReport,
  getVehicleReport
} from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/summary', protect, getSummaryReport);
router.get('/fuel', protect, getFuelReport);
router.get('/drivers', protect, getDriverReport);
router.get('/vehicles', protect, getVehicleReport);

export default router;
