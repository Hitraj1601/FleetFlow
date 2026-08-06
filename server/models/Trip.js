import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const tripSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    driver_id: {
      type: String,
      ref: 'Driver',
      required: true
    },
    vehicle_id: {
      type: String,
      ref: 'Vehicle',
      required: true
    },
    owner_id: {
      type: String,
      ref: 'Owner',
      default: null
    },
    start_time: {
      type: Date,
      default: Date.now
    },
    end_time: {
      type: Date,
      default: null
    },
    start_lat: {
      type: Number,
      default: 0
    },
    start_lng: {
      type: Number,
      default: 0
    },
    end_lat: {
      type: Number,
      default: null
    },
    end_lng: {
      type: Number,
      default: null
    },
    distance: {
      type: Number,
      default: 0
    },
    duration: {
      type: Number,
      default: 0
    },
    avg_speed: {
      type: Number,
      default: 0
    },
    weight_of_goods: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['STARTED', 'COMPLETED', 'CANCELLED', 'PLANNED', 'DISPATCHED', 'IN_PROGRESS', 'Draft'],
      default: 'STARTED'
    },
    start_location: {
      address: { type: String, default: '' },
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 }
    },
    end_location: {
      address: { type: String, default: '' },
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 }
    },
    fuel_cost: { type: Number, default: 0 },
    trip_cost: { type: Number, default: 0 }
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

const Trip = mongoose.model('Trip', tripSchema);

export default Trip;
