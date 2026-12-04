import mongoose from 'mongoose';

export const MEDIA_KINDS = Object.freeze({
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
});

const mediaAssetSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Conversation reference is required'],
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader reference is required'],
    },
    mediaKind: {
      type: String,
      enum: Object.values(MEDIA_KINDS),
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      required: true,
      trim: true,
    },
    cloudinaryResourceType: {
      type: String,
      enum: ['image', 'video', 'raw'],
      required: true,
    },
    deliveryType: {
      type: String,
      enum: ['authenticated', 'private', 'upload'],
      default: 'authenticated',
    },
    secureUrl: {
      type: String,
      required: true,
      trim: true,
    },
    format: {
      type: String,
      default: '',
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
      max: 50 * 1024 * 1024,
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    duration: {
      type: Number,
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

mediaAssetSchema.index({ conversation: 1, createdAt: -1 });
mediaAssetSchema.index({ uploadedBy: 1, createdAt: -1 });
mediaAssetSchema.index({ cloudinaryPublicId: 1 });

const MediaAsset = mongoose.model('MediaAsset', mediaAssetSchema);

export default MediaAsset;
