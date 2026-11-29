const express = require('express');
const {
  getAdminStats,
  getAllUsers,
  updateUserAccount,
  deleteUserAccount,
  getAllNotesForModeration,
  deleteNoteAsAdmin,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id', updateUserAccount);
router.delete('/users/:id', deleteUserAccount);
router.get('/notes', getAllNotesForModeration);
router.delete('/notes/:id', deleteNoteAsAdmin);

module.exports = router;
