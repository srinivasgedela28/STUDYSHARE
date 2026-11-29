const express = require('express');
const {
  getBookmarks,
  toggleBookmark,
  removeBookmark,
} = require('../controllers/bookmarkController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getBookmarks);
router.post('/:noteId', toggleBookmark);
router.delete('/:noteId', removeBookmark);

module.exports = router;
