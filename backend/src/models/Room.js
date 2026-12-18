import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  roomNumber: {
    type: String,
    required: [true, 'Room number is required'],
    unique: true,
    trim: true,
  },
  roomType: {
    type: String,
    required: [true, 'Room type is required'],
    enum: ['Single', 'Double', 'Deluxe'],
  },
  pricePerNight: {
    type: Number,
    required: [true, 'Price per night is required'],
    min: 0,
  },
  capacity: {
    type: Number,
    required: [true, 'Capacity is required'],
    min: 1,
  },
  amenities: {
    type: [String],
    default: [],
  },
  status: {
    type: String,
    enum: ['Available', 'Maintenance'],
    default: 'Available',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Room = mongoose.model('Room', roomSchema);

export default Room;
