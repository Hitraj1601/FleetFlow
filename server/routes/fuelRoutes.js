import express from 'express';
import {
  createFuelLog,
  getFuelLogs,
  getFuelSummary,
  getFuelLogById,
  updateFuelLog,
  deleteFuelLog
} from '../controllers/fuelController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createFuelLog);
router.get('/', protect, getFuelLogs);
router.get('/summary', protect, getFuelSummary);
router.get('/:fuel_id', protect, getFuelLogById);
router.patch('/:fuel_id', protect, updateFuelLog);
router.delete('/:fuel_id', protect, deleteFuelLog);

export default router;
