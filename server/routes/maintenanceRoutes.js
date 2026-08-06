import express from 'express';
import {
  createMaintenanceLog,
  getMaintenanceLogs,
  getMaintenanceById,
  updateMaintenanceLog,
  deleteMaintenanceLog,
  uploadMaintenanceInvoice
} from '../controllers/maintenanceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../utils/upload.js';

const router = express.Router();

router.post('/', protect, createMaintenanceLog);
router.get('/', protect, getMaintenanceLogs);
router.get('/:maintenance_id', protect, getMaintenanceById);
router.patch('/:maintenance_id', protect, updateMaintenanceLog);
router.delete('/:maintenance_id', protect, deleteMaintenanceLog);
router.post('/:maintenance_id/invoice', protect, upload.single('invoice_file'), uploadMaintenanceInvoice);

export default router;
