const path = require('path');
const multer = require('multer');

const MAX_SIZE_MB = Number(process.env.MAX_PDF_SIZE_MB) || 15;
const MAX_FILE_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = ext === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    const err = new Error('Only PDF files (.pdf) are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

const uploadPdfMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

const validatePdfMagicBytes = (buffer) => {
  if (!buffer || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
};

module.exports = {
  uploadPdfMiddleware,
  validatePdfMagicBytes,
  MAX_SIZE_MB,
};
