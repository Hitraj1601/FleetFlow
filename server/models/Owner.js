import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const ownerSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => uuidv4()
    },
    user_id: {
      type: String,
      ref: 'User',
      required: true
    },
    company_name: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      default: ''
    },
    city: {
      type: String,
      default: ''
    },
    state: {
      type: String,
      default: ''
    },
    country: {
      type: String,
      default: ''
    },
    is_deleted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform: function (doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.is_deleted;
        return ret;
      }
    }
  }
);

const Owner = mongoose.model('Owner', ownerSchema);

export default Owner;
