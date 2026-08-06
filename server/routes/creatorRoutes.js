import express from 'express';
import { getSystemStats, getAllOwners } from '../controllers/creatorController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', protect, authorize('SUPERADMIN', 'CREATOR'), getSystemStats);
router.get('/owners', protect, authorize('SUPERADMIN', 'CREATOR'), getAllOwners);

export default router;
