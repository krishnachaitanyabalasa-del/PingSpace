import multer from 'multer';
import {
  MAX_MEDIA_FILE_SIZE_BYTES,
  validateMediaDescriptor,
} from '../utils/mediaValidation.js';

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  try {
    validateMediaDescriptor({
      mimeType: file.mimetype,
      originalname: file.originalname,
    });
    cb(null, true);
  } catch (error) {
    cb(error, false);
  }
};

export const uploadMediaSingle = multer({
  storage,
  limits: {
    fileSize: MAX_MEDIA_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
}).single('file');
