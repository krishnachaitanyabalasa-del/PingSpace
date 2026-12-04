import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import env from '../config/env.js';
import HTTP_STATUS from '../constants/httpStatus.js';
import { MediaAsset, Message, MESSAGE_TYPES } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import {
  validateMediaDescriptor,
  verifyMediaFileSignature,
} from '../utils/mediaValidation.js';
import { assertConversationParticipant, createMessage } from './conversation.service.js';

const streamUploadToCloudinary = ({ buffer, folder, resourceType }) =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        type: 'authenticated',
        access_mode: 'authenticated',
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(
            new ApiError(
              HTTP_STATUS.SERVICE_UNAVAILABLE,
              error.message || 'Cloudinary media upload failed',
              { code: 'MEDIA_UPLOAD_FAILED' }
            )
          );
          return;
        }
        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });

const cleanupCloudinaryAsset = async (publicId, resourceType) => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
      invalidate: true,
    });
  } catch {
    // Best-effort cleanup if DB persistence fails after upload
  }
};

/**
 * Validates, uploads private media to Cloudinary, persists MediaAsset & Message metadata.
 */
export const uploadConversationMedia = async ({
  conversationId,
  currentUserId,
  file,
  content = '',
  replyTo,
  clientMessageId,
  deliveredToUserIds = [],
}) => {
  if (!file || !file.buffer) {
    throw ApiError.badRequest('Media file is required', { field: 'file' }, 'FILE_REQUIRED');
  }

  await assertConversationParticipant(conversationId, currentUserId);

  const { mediaKind, baseMime, cloudinaryResourceType } = validateMediaDescriptor({
    mimeType: file.mimetype,
    originalname: file.originalname,
  });
  verifyMediaFileSignature(file.buffer, baseMime);

  if (clientMessageId) {
    const existing = await Message.findOne({
      conversation: conversationId,
      sender: currentUserId,
      clientMessageId,
    })
      .populate('sender', 'name username email profilePicture bio isOnline lastSeenAt')
      .lean();

    if (existing) {
      return {
        message: existing,
        isDuplicate: true,
        participantIds: [],
      };
    }
  }

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Cloudinary storage is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to server/.env.',
      { code: 'CLOUDINARY_NOT_CONFIGURED' }
    );
  }

  const uploadResult = await streamUploadToCloudinary({
    buffer: file.buffer,
    folder: `${env.cloudinary.folder}/${conversationId}`,
    resourceType: cloudinaryResourceType,
  });

  let mediaAsset;
  try {
    mediaAsset = await MediaAsset.create({
      conversation: conversationId,
      uploadedBy: currentUserId,
      mediaKind,
      cloudinaryPublicId: uploadResult.public_id,
      cloudinaryResourceType,
      deliveryType: 'authenticated',
      secureUrl: uploadResult.secure_url,
      format: uploadResult.format || '',
      mimeType: baseMime,
      fileName: file.originalname || `${mediaKind}.${uploadResult.format || 'bin'}`,
      sizeBytes: file.size || file.buffer.length,
      width: uploadResult.width ?? null,
      height: uploadResult.height ?? null,
      duration: uploadResult.duration ?? null,
    });

    const messageType =
      mediaKind === 'image'
        ? MESSAGE_TYPES.IMAGE
        : mediaKind === 'video'
          ? MESSAGE_TYPES.VIDEO
          : MESSAGE_TYPES.AUDIO;

    const attachment = {
      mediaId: mediaAsset._id,
      url: `${env.apiPrefix}/media/${mediaAsset._id}`,
      cloudinaryUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      mediaKind,
      mimeType: baseMime,
      fileName: mediaAsset.fileName,
      format: mediaAsset.format,
      sizeBytes: mediaAsset.sizeBytes,
      width: mediaAsset.width,
      height: mediaAsset.height,
      duration: mediaAsset.duration,
    };

    const result = await createMessage({
      conversationId,
      currentUserId,
      content,
      messageType,
      attachments: [attachment],
      replyTo,
      clientMessageId,
      deliveredToUserIds,
    });

    return {
      ...result,
      mediaAsset,
    };
  } catch (error) {
    if (mediaAsset?._id) {
      await MediaAsset.deleteOne({ _id: mediaAsset._id }).catch(() => {});
    }
    await cleanupCloudinaryAsset(uploadResult.public_id, cloudinaryResourceType);
    throw error;
  }
};

/**
 * Verifies user access to a private media asset and builds a short-lived signed Cloudinary URL.
 */
export const resolvePrivateMediaUrl = async ({ mediaId, currentUserId }) => {
  const mediaAsset = await MediaAsset.findById(mediaId).lean();
  if (!mediaAsset) {
    throw ApiError.notFound('Media asset not found', 'MEDIA_NOT_FOUND');
  }

  await assertConversationParticipant(mediaAsset.conversation, currentUserId);

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'Cloudinary storage is not configured',
      { code: 'CLOUDINARY_NOT_CONFIGURED' }
    );
  }

  const signedUrl = cloudinary.url(mediaAsset.cloudinaryPublicId, {
    resource_type: mediaAsset.cloudinaryResourceType,
    type: mediaAsset.deliveryType || 'authenticated',
    sign_url: true,
    secure: true,
    ...(mediaAsset.format ? { format: mediaAsset.format } : {}),
  });

  return {
    signedUrl,
    mediaAsset,
  };
};
