import express from 'express';
import { registerOwner, login, me, logout } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerOwner);
router.post('/login', login);
router.get('/me', protect, me);
router.post('/logout', logout);

export default router;
