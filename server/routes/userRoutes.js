import express from 'express';
import { getProfile, updateProfile, uploadAvatar } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { upload } from '../utils/upload.js';

const router = express.Router();

router.get('/profile', protect, getProfile);
router.patch('/profile', protect, updateProfile);
router.post('/avatar', protect, upload.single('file'), uploadAvatar);

export default router;
