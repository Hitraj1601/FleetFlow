import express from 'express';
import { createRedZone, getRedZones, deleteRedZone } from '../controllers/redZoneController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createRedZone);
router.get('/', protect, getRedZones);
router.delete('/:id', protect, deleteRedZone);

export default router;
