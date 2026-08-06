import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const maintenanceLogSchema = new mongoose.Schema(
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
    service_date: {
      type: String,
      required: true
    },
    next_service: {
      type: String,
      default: ''
    },
    cost: {
      type: Number,
      required: true
    },
    remarks: {
      type: String,
      default: ''
    },
    service_center: {
      type: String,
      default: ''
    },
    invoice_url: {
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

const MaintenanceLog = mongoose.model('MaintenanceLog', maintenanceLogSchema);

export default MaintenanceLog;
