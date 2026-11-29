import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a workspace name'],
      trim: true,
      maxlength: [60, 'Workspace name cannot exceed 60 characters']
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Description cannot exceed 300 characters']
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'archived'],
      default: 'active',
      index: true
    },
    suspendedAt: {
      type: Date,
      default: null
    },
    suspendedReason: {
      type: String,
      default: ''
    },
    members: [memberSchema]
  },
  {
    timestamps: true
  }
);

workspaceSchema.index({ 'members.user': 1 });
workspaceSchema.index({ owner: 1 });
workspaceSchema.index({ status: 1 });

export const Workspace = mongoose.model('Workspace', workspaceSchema);
