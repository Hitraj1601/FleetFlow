import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const driverSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    user_id: {
      type: String,
      ref: 'User',
      default: null
    },
    owner_id: {
      type: String,
      ref: 'Owner',
      default: null
    },
    contact: {
      type: String,
      required: true
    },
    license_number: {
      type: String,
      required: true,
      trim: true
    },
    license_expiry: {
      type: String,
      required: true
    },
    dob: {
      type: String,
      default: ''
    },
    joining_date: {
      type: String,
      default: ''
    },
    salary: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'On Duty', 'Off Duty', 'On Trip'],
      default: 'ACTIVE'
    },
    documents: {
      license_photo: { type: String, default: '' },
      address_proof: { type: String, default: '' }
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

const Driver = mongoose.model('Driver', driverSchema);

export default Driver;
