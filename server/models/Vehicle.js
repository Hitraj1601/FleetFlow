import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const vehicleSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    owner_id: {
      type: String,
      ref: 'Owner',
      default: null
    },
    registration_number: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    vehicle_type: {
      type: String,
      required: true,
      default: 'Truck'
    },
    brand: {
      type: String,
      default: ''
    },
    model: {
      type: String,
      required: true
    },
    purchase_date: {
      type: String,
      default: ''
    },
    fuel_type: {
      type: String,
      default: 'Diesel'
    },
    tank_capacity: {
      type: Number,
      default: 0
    },
    estimated_curr_mileage: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'Available', 'On Trip', 'In Shop', 'Out of Service'],
      default: 'ACTIVE'
    },
    documents: {
      insurance: { type: String, default: '' },
      puc: { type: String, default: '' },
      rc_book: { type: String, default: '' },
      vehicle_photo: { type: String, default: '' }
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform: function (doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

export default Vehicle;
