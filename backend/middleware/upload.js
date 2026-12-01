const path = require('path');
const multer = require('multer');

const MAX_SIZE_MB = Number(process.env.MAX_PDF_SIZE_MB) || 15;
const MAX_FILE_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const ALLOWED_PDF_MIMES = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/acrobat',
  'applications/vnd.pdf',
  'application/octet-stream',
]);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = !file.mimetype || ALLOWED_PDF_MIMES.has(file.mimetype.toLowerCase());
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
  // Per PDF spec, %PDF- header must appear within the first 1024 bytes
  return buffer.subarray(0, 1024).includes('%PDF-');
};

module.exports = {
  uploadPdfMiddleware,
  validatePdfMagicBytes,
  MAX_SIZE_MB,
};
