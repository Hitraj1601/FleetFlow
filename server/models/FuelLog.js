import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const fuelLogSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    vehicle_id: {
      type: String,
      ref: 'Vehicle',
      required: true
    },
    trip_id: {
      type: String,
      ref: 'Trip',
      default: null
    },
    liters: {
      type: Number,
      required: true
    },
    price_per_liter: {
      type: Number,
      default: 0
    },
    cost: {
      type: Number,
      required: true
    },
    odometer: {
      type: Number,
      default: 0
    },
    fuel_station: {
      type: String,
      default: ''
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

const FuelLog = mongoose.model('FuelLog', fuelLogSchema);

export default FuelLog;
