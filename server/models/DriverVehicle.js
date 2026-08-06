import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const driverVehicleSchema = new mongoose.Schema(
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
    assigned_from: {
      type: Date,
      default: Date.now
    },
    assigned_to: {
      type: Date,
      default: null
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

const DriverVehicle = mongoose.model('DriverVehicle', driverVehicleSchema);

export default DriverVehicle;
