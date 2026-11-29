const express = require('express');
const {
  getNotesMeta,
  getNotes,
  getMyNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  serveNoteFile,
} = require('../controllers/noteController');
const { protect, optionalAuth } = require('../middleware/auth');
const { uploadPdfMiddleware } = require('../middleware/upload');

const router = express.Router();

router.get('/meta', optionalAuth, getNotesMeta);
router.get('/my', protect, getMyNotes);
router.get('/', optionalAuth, getNotes);
router.post('/', protect, uploadPdfMiddleware.single('file'), createNote);
router.get('/:id/file', serveNoteFile);
router.get('/:id', optionalAuth, getNoteById);
router.patch('/:id', protect, updateNote);
router.delete('/:id', protect, deleteNote);

module.exports = router;
