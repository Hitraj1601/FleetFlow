import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const gpsLogSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    trip_id: {
      type: String,
      ref: 'Trip',
      default: null
    },
    vehicle_id: {
      type: String,
      ref: 'Vehicle',
      default: null
    },
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    },
    speed: {
      type: Number,
      default: 0
    },
    heading: {
      type: Number,
      default: 0
    },
    accuracy: {
      type: Number,
      default: 0
    },
    recorded_at: {
      type: Date,
      default: Date.now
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

const GPSLog = mongoose.model('GPSLog', gpsLogSchema);

export default GPSLog;
