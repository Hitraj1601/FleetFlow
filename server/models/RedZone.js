import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const redZoneSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    owner_id: {
      type: String,
      ref: 'Owner',
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    latitude: {
      type: Number,
      required: true
    },
    longitude: {
      type: Number,
      required: true
    },
    radius_meters: {
      type: Number,
      default: 500
    },
    alert_email: {
      type: String,
      default: ''
    },
    is_active: {
      type: Boolean,
      default: true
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

const RedZone = mongoose.model('RedZone', redZoneSchema);

export default RedZone;
