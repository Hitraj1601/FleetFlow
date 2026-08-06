import express from 'express';
import { sendNotificationEmail } from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/send-email', protect, sendNotificationEmail);

export default router;
