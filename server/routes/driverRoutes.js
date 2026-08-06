import express from 'express';
import {
  createDriver,
  getDrivers,
  getDriverById,
  updateDriver,
  uploadDriverDocuments
} from '../controllers/driverController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../utils/upload.js';

const router = express.Router();

router.post('/', protect, createDriver);
router.get('/', protect, getDrivers);
router.get('/:driver_id', protect, getDriverById);
router.patch('/:driver_id', protect, updateDriver);
router.post(
  '/:driver_id/documents',
  protect,
  upload.fields([
    { name: 'license_photo', maxCount: 1 },
    { name: 'address_proof', maxCount: 1 }
  ]),
  uploadDriverDocuments
);

export default router;
