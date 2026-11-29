import mongoose from 'mongoose';

const conditionSchema = new mongoose.Schema(
  {
    field: {
      type: String,
      required: true,
      enum: ['priority', 'list', 'assignedTo', 'labels', 'dueDate']
    },
    operator: {
      type: String,
      required: true,
      enum: ['equals', 'not_equals', 'contains', 'is_empty', 'is_not_empty']
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    }
  },
  { _id: false }
);

const actionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        'SEND_NOTIFICATION',
        'CHANGE_PRIORITY',
        'MOVE_CARD',
        'ASSIGN_MEMBER',
        'ADD_LABEL',
        'LOG_ACTIVITY'
      ]
    },
    params: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { _id: false }
);

const automationRuleSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true
    },
    board: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Board',
      default: null,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Rule name is required'],
      trim: true,
      maxlength: [100, 'Rule name cannot exceed 100 characters']
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    trigger: {
      type: String,
      required: true,
      enum: [
        'TASK_CREATED',
        'TASK_ASSIGNED',
        'CARD_MOVED',
        'PRIORITY_CHANGED',
        'CHECKLIST_COMPLETED',
        'DUE_DATE_APPROACHING'
      ]
    },
    conditions: [conditionSchema],
    actions: [actionSchema],
    enabled: {
      type: Boolean,
      default: true,
      index: true
    },
    executionCount: {
      type: Number,
      default: 0
    },
    lastExecutedAt: {
      type: Date,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

automationRuleSchema.index({ workspace: 1, enabled: 1 });

export const AutomationRule = mongoose.model('AutomationRule', automationRuleSchema);
