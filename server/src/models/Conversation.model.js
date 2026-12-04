import mongoose from 'mongoose';

export const CONVERSATION_TYPES = Object.freeze({
  DIRECT: 'direct',
  GROUP: 'group',
});

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: Object.values(CONVERSATION_TYPES),
      default: CONVERSATION_TYPES.DIRECT,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    directKey: {
      type: String,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Conversation name cannot exceed 80 characters'],
    },
    groupAvatar: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Conversation creator is required'],
    },
    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

conversationSchema.pre('validate', function assignDirectKey(next) {
  if (!Array.isArray(this.participants) || this.participants.length < 2) {
    this.invalidate('participants', 'Conversation requires at least 2 participants');
    return next();
  }

  if (this.type === CONVERSATION_TYPES.DIRECT && this.participants.length === 2) {
    const sortedIds = this.participants.map((id) => id.toString()).sort();
    this.directKey = `${sortedIds[0]}:${sortedIds[1]}`;
  }

  return next();
});

// Fast sidebar inbox queries and canonical direct-message uniqueness
conversationSchema.index({ participants: 1, lastMessageAt: -1 });
conversationSchema.index({ directKey: 1 }, { unique: true, sparse: true });
conversationSchema.index({ lastMessage: 1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
