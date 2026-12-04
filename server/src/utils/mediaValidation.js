import path from 'node:path';
import ApiError from './ApiError.js';

export const MAX_MEDIA_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_MEDIA_RULES = Object.freeze({
  image: {
    mimeTypes: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
    extensions: new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']),
    cloudinaryResourceType: 'image',
  },
  video: {
    mimeTypes: new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']),
    extensions: new Set(['.mp4', '.m4v', '.webm', '.mov', '.ogv']),
    cloudinaryResourceType: 'video',
  },
  audio: {
    mimeTypes: new Set([
      'audio/webm',
      'audio/ogg',
      'audio/mpeg',
      'audio/mp3',
      'audio/mp4',
      'audio/x-m4a',
      'audio/wav',
      'audio/x-wav',
      'audio/aac',
    ]),
    extensions: new Set(['.webm', '.ogg', '.oga', '.opus', '.mp3', '.m4a', '.mp4', '.wav', '.aac']),
    cloudinaryResourceType: 'video',
  },
});

export const normalizeMimeType = (mimeType = '') =>
  mimeType.split(';')[0].trim().toLowerCase();

/**
 * Resolves the media category ('image' | 'video' | 'audio') and validates MIME + file extension.
 */
export const validateMediaDescriptor = ({ mimeType, originalname = '' }) => {
  const baseMime = normalizeMimeType(mimeType);
  const ext = path.extname(originalname).toLowerCase();

  for (const [mediaKind, rule] of Object.entries(ALLOWED_MEDIA_RULES)) {
    if (rule.mimeTypes.has(baseMime)) {
      if (ext && !rule.extensions.has(ext)) {
        throw ApiError.badRequest(
          `File extension ${ext} does not match MIME type ${baseMime}`,
          { field: 'file', mimeType: baseMime, extension: ext },
          'INVALID_MEDIA_FORMAT'
        );
      }

      return {
        mediaKind,
        baseMime,
        extension: ext,
        cloudinaryResourceType: rule.cloudinaryResourceType,
      };
    }
  }

  throw ApiError.badRequest(
    `Unsupported media type "${baseMime || 'unknown'}". Allowed formats: JPEG, PNG, WEBP, GIF, MP4, WEBM, MOV, OGG, MP3, M4A, WAV, AAC.`,
    { field: 'file', mimeType: baseMime },
    'UNSUPPORTED_MEDIA_TYPE'
  );
};

const startsWithBytes = (buf, bytes, offset = 0) =>
  buf.length >= offset + bytes.length &&
  bytes.every((byte, idx) => buf[offset + idx] === byte);

const startsWithAscii = (buf, text, offset = 0) =>
  buf.length >= offset + text.length &&
  buf.subarray(offset, offset + text.length).toString('ascii') === text;

/**
 * Verifies magic-byte file signatures against the declared MIME type to reject spoofed uploads.
 */
export const verifyMediaFileSignature = (buffer, baseMime) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    throw ApiError.badRequest('Uploaded media file is empty or corrupted', null, 'CORRUPT_MEDIA');
  }

  if (buffer.length > MAX_MEDIA_FILE_SIZE_BYTES) {
    throw new ApiError(413, 'File exceeds the 50 MB maximum size limit', {
      code: 'FILE_TOO_LARGE',
    });
  }

  let valid = false;

  switch (baseMime) {
    case 'image/jpeg':
      valid = startsWithBytes(buffer, [0xff, 0xd8, 0xff]);
      break;
    case 'image/png':
      valid = startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      break;
    case 'image/gif':
      valid = startsWithAscii(buffer, 'GIF87a') || startsWithAscii(buffer, 'GIF89a');
      break;
    case 'image/webp':
      valid = startsWithAscii(buffer, 'RIFF', 0) && startsWithAscii(buffer, 'WEBP', 8);
      break;
    case 'video/mp4':
    case 'video/quicktime':
    case 'audio/mp4':
    case 'audio/x-m4a':
      valid = startsWithAscii(buffer, 'ftyp', 4);
      break;
    case 'video/webm':
    case 'audio/webm':
      valid = startsWithBytes(buffer, [0x1a, 0x45, 0xdf, 0xa3]);
      break;
    case 'video/ogg':
    case 'audio/ogg':
      valid = startsWithAscii(buffer, 'OggS');
      break;
    case 'audio/wav':
    case 'audio/x-wav':
      valid = startsWithAscii(buffer, 'RIFF', 0) && startsWithAscii(buffer, 'WAVE', 8);
      break;
    case 'audio/mpeg':
    case 'audio/mp3':
      valid =
        startsWithAscii(buffer, 'ID3') ||
        (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
      break;
    case 'audio/aac':
      valid =
        (buffer[0] === 0xff && (buffer[1] & 0xf0) === 0xf0) ||
        startsWithAscii(buffer, 'ftyp', 4);
      break;
    default:
      valid = false;
  }

  if (!valid) {
    throw ApiError.badRequest(
      `File content does not match declared ${baseMime} format`,
      { field: 'file', mimeType: baseMime },
      'INVALID_FILE_SIGNATURE'
    );
  }
};
