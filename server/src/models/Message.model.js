import mongoose from 'mongoose';

export const MESSAGE_TYPES = Object.freeze({
  TEXT: 'text',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  FILE: 'file',
  SYSTEM: 'system',
});

const attachmentSchema = new mongoose.Schema(
  {
    mediaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MediaAsset',
      default: null,
    },
    url: { type: String, required: true, trim: true },
    cloudinaryUrl: { type: String, default: '', trim: true, select: false },
    publicId: { type: String, default: '', trim: true },
    mediaKind: {
      type: String,
      enum: ['image', 'video', 'audio', 'file'],
      default: 'file',
    },
    mimeType: { type: String, default: '', trim: true },
    fileName: { type: String, default: '', trim: true },
    format: { type: String, default: '', trim: true },
    sizeBytes: { type: Number, default: 0, min: 0 },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    duration: { type: Number, default: null },
  },
  { _id: false }
);

const deliveryReceiptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    deliveredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const readReceiptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    readAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Conversation reference is required'],
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender reference is required'],
    },
    content: {
      type: String,
      trim: true,
      default: '',
      maxlength: [4000, 'Message cannot exceed 4000 characters'],
    },
    messageType: {
      type: String,
      enum: Object.values(MESSAGE_TYPES),
      default: MESSAGE_TYPES.TEXT,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    clientMessageId: {
      type: String,
      trim: true,
    },
    deliveredTo: {
      type: [deliveryReceiptSchema],
      default: [],
    },
    readBy: {
      type: [readReceiptSchema],
      default: [],
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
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

messageSchema.pre('validate', function ensureContentOrAttachment(next) {
  const hasContent = Boolean(this.content && this.content.trim().length > 0);
  const hasAttachments = Array.isArray(this.attachments) && this.attachments.length > 0;
  if (!hasContent && !hasAttachments) {
    this.invalidate('content', 'Message must contain text content or an attachment');
  }
  next();
});

// Fast deterministic cursor pagination and sender/soft-delete filtering
messageSchema.index({ conversation: 1, deletedAt: 1, createdAt: -1, _id: -1 });
messageSchema.index({ conversation: 1, deletedAt: 1, createdAt: 1, _id: 1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index(
  { conversation: 1, sender: 1, clientMessageId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMessageId: { $type: 'string' } },
  }
);

const Message = mongoose.model('Message', messageSchema);

export default Message;
