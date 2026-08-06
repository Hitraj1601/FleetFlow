import express from 'express';
import {
  createAssignment,
  getAssignments,
  getAssignmentById,
  updateAssignment,
  deleteAssignment
} from '../controllers/assignmentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createAssignment);
router.get('/', protect, getAssignments);
router.get('/:assignment_id', protect, getAssignmentById);
router.patch('/:assignment_id', protect, updateAssignment);
router.delete('/:assignment_id', protect, deleteAssignment);

export default router;
