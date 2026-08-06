import express from 'express';
import {
  createTrip,
  startTrip,
  endTrip,
  getTrips,
  getTripById,
  updateTrip,
  calculateRoute
} from '../controllers/tripController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createTrip);
router.post('/calculate-route', protect, calculateRoute);
router.post('/:trip_id/start', protect, startTrip);
router.post('/:trip_id/end', protect, endTrip);
router.get('/', protect, getTrips);
router.get('/:trip_id', protect, getTripById);
router.patch('/:trip_id', protect, updateTrip);

export default router;
