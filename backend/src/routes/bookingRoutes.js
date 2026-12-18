import express from 'express';
import {
  createBooking,
  getAllBookings,
  getBookingById,
  getBookingsByCustomer,
  cancelBooking,
  updateBooking,
  deleteBooking,
} from '../controllers/bookingController.js';

const router = express.Router();

router.post('/', createBooking);
router.get('/', getAllBookings);
router.get('/customer/:customerId', getBookingsByCustomer);
router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelBooking);
router.put('/:id', updateBooking);
router.delete('/:id', deleteBooking);

export default router;
