export const MAX_MEDIA_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const ACCEPT_MEDIA_INPUT =
  'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,video/ogg,audio/webm,audio/ogg,audio/mpeg,audio/mp4,audio/wav,audio/aac';

const ALLOWED_MEDIA = {
  image: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  video: new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg']),
  audio: new Set([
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
};

export const normalizeMimeType = (mimeType = '') =>
  mimeType.split(';')[0].trim().toLowerCase();

export const resolveMediaKindFromMime = (mimeType = '') => {
  const baseMime = normalizeMimeType(mimeType);
  for (const [kind, set] of Object.entries(ALLOWED_MEDIA)) {
    if (set.has(baseMime)) return kind;
  }
  return null;
};

export const validateClientMediaFile = (file) => {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  if (file.size === 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }

  if (file.size > MAX_MEDIA_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File "${file.name}" exceeds the 50 MB maximum size limit.`,
    };
  }

  const mediaKind = resolveMediaKindFromMime(file.type);
  if (!mediaKind) {
    return {
      valid: false,
      error: `Unsupported file format (${file.type || 'unknown'}). Allowed: JPEG, PNG, WEBP, GIF, MP4, WEBM, MOV, OGG, MP3, M4A, WAV, AAC.`,
    };
  }

  return { valid: true, mediaKind, baseMime: normalizeMimeType(file.type) };
};

export const formatFileSize = (bytes = 0) => {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const formatRecordingTime = (totalSeconds = 0) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};
