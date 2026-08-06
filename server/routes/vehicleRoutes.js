import express from 'express';
import {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
  uploadVehicleDocuments
} from '../controllers/vehicleController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../utils/upload.js';

const router = express.Router();

router.post('/', protect, createVehicle);
router.get('/', protect, getVehicles);
router.get('/:vehicle_id', protect, getVehicleById);
router.patch('/:vehicle_id', protect, updateVehicle);
router.post(
  '/:vehicle_id/documents',
  protect,
  upload.fields([
    { name: 'insurance', maxCount: 1 },
    { name: 'puc', maxCount: 1 },
    { name: 'rc_book', maxCount: 1 },
    { name: 'vehicle_photo', maxCount: 1 }
  ]),
  uploadVehicleDocuments
);

export default router;
