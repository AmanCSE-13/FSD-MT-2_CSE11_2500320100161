import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Room from '../models/Room.js';
import Customer from '../models/Customer.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function validateAndComputeBooking({
  roomId,
  customerId,
  checkInDate,
  checkOutDate,
  numberOfGuests,
  excludeBookingId = null,
}) {
  if (!mongoose.isValidObjectId(roomId)) {
    throw httpError(400, 'Invalid roomId');
  }
  if (!mongoose.isValidObjectId(customerId)) {
    throw httpError(400, 'Invalid customerId');
  }

  const [room, customer] = await Promise.all([
    Room.findById(roomId),
    Customer.findById(customerId),
  ]);

  if (!room) throw httpError(404, 'Room not found');
  if (!customer) throw httpError(404, 'Customer not found');

  if (room.status !== 'Available') {
    throw httpError(400, `Room ${room.roomNumber} is currently under Maintenance`);
  }

  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
    throw httpError(400, 'Valid checkInDate and checkOutDate are required');
  }
  if (checkOut <= checkIn) {
    throw httpError(400, 'Check-out date must be after check-in date');
  }

  const guests = Number(numberOfGuests);
  if (!Number.isFinite(guests) || guests < 1) {
    throw httpError(400, 'Number of guests must be at least 1');
  }
  if (guests > room.capacity) {
    throw httpError(
      400,
      `Number of guests (${guests}) exceeds room capacity (${room.capacity})`
    );
  }

  const overlapQuery = {
    roomId,
    bookingStatus: 'Confirmed',
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn },
  };
  if (excludeBookingId) {
    overlapQuery._id = { $ne: excludeBookingId };
  }

  const conflict = await Booking.findOne(overlapQuery);
  if (conflict) {
    throw httpError(409, `Room ${room.roomNumber} is already booked for the selected dates`);
  }

  const nights = Math.max(1, Math.ceil((checkOut - checkIn) / MS_PER_DAY));
  const totalAmount = nights * room.pricePerNight;

  return { checkIn, checkOut, guests, totalAmount };
}

// POST /api/bookings - Create a room booking
export const createBooking = async (req, res) => {
  try {
    const customerId = req.body.customerId ?? req.body.customer;
    const roomId = req.body.roomId ?? req.body.room;
    const { checkInDate, checkOutDate, numberOfGuests } = req.body;

    const { checkIn, checkOut, guests, totalAmount } = await validateAndComputeBooking({
      roomId,
      customerId,
      checkInDate,
      checkOutDate,
      numberOfGuests,
    });

    const booking = await Booking.create({
      customerId,
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfGuests: guests,
      totalAmount,
      bookingStatus: 'Confirmed',
    });

    const populated = await booking.populate(['customerId', 'roomId']);
    res.status(201).json(populated);
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
};

// GET /api/bookings - Retrieve all bookings
export const getAllBookings = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.bookingStatus = req.query.status;
    }

    const bookings = await Booking.find(filter)
      .populate('customerId')
      .populate('roomId')
      .sort({ bookingDate: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/bookings/:id - Retrieve booking by ID
export const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customerId')
      .populate('roomId');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.status(200).json(booking);
  } catch (error) {
    res.status(400).json({ message: 'Invalid booking ID' });
  }
};

// GET /api/bookings/customer/:customerId - Retrieve bookings by customer ID
export const getBookingsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!mongoose.isValidObjectId(customerId)) {
      return res.status(400).json({ message: 'Invalid customer ID' });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    const bookings = await Booking.find({ customerId })
      .populate('customerId')
      .populate('roomId')
      .sort({ bookingDate: -1 });

    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/bookings/:id/cancel - Cancel a booking
export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.bookingStatus === 'Cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    booking.bookingStatus = 'Cancelled';
    await booking.save();

    const populated = await booking.populate(['customerId', 'roomId']);
    res.status(200).json(populated);
  } catch (error) {
    res.status(400).json({ message: 'Invalid booking ID' });
  }
};

// PUT /api/bookings/:id - Update booking details
export const updateBooking = async (req, res) => {
  try {
    const existing = await Booking.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const nextRoomId = req.body.roomId ?? req.body.room ?? existing.roomId;
    const nextCustomerId = req.body.customerId ?? req.body.customer ?? existing.customerId;
    const nextCheckIn = req.body.checkInDate ?? existing.checkInDate;
    const nextCheckOut = req.body.checkOutDate ?? existing.checkOutDate;
    const nextGuests = req.body.numberOfGuests ?? existing.numberOfGuests;
    const nextStatus = req.body.bookingStatus ?? existing.bookingStatus;

    if (nextStatus === 'Confirmed') {
      const { checkIn, checkOut, guests, totalAmount } = await validateAndComputeBooking({
        roomId: nextRoomId,
        customerId: nextCustomerId,
        checkInDate: nextCheckIn,
        checkOutDate: nextCheckOut,
        numberOfGuests: nextGuests,
        excludeBookingId: existing._id,
      });

      existing.roomId = nextRoomId;
      existing.customerId = nextCustomerId;
      existing.checkInDate = checkIn;
      existing.checkOutDate = checkOut;
      existing.numberOfGuests = guests;
      existing.totalAmount = totalAmount;
    }

    existing.bookingStatus = nextStatus;
    await existing.save();

    const populated = await existing.populate(['customerId', 'roomId']);
    res.status(200).json(populated);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    res.status(error.status || 400).json({ message: error.message });
  }
};

// DELETE /api/bookings/:id - Delete a booking
export const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.status(200).json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(400).json({ message: 'Invalid booking ID' });
  }
};
