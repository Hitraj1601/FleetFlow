import express from 'express';
import { getOwnerById, updateOwner, deleteOwner } from '../controllers/ownerController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/:owner_id', protect, getOwnerById);
router.patch('/:owner_id', protect, updateOwner);
router.delete('/:owner_id', protect, deleteOwner);

export default router;
