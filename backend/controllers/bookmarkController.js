const Bookmark = require('../models/Bookmark');
const Note = require('../models/Note');

// GET /api/bookmarks
const getBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: 'noteId',
        populate: {
          path: 'uploadedBy',
          select: 'name department semester',
        },
      });

    const notes = bookmarks
      .filter((b) => Boolean(b.noteId))
      .map((b) => ({
        ...b.noteId.toObject(),
        bookmarkedAt: b.createdAt,
        isBookmarked: true,
      }));

    res.json({ bookmarks: notes });
  } catch (error) {
    next(error);
  }
};

// POST /api/bookmarks/:noteId
const toggleBookmark = async (req, res, next) => {
  try {
    const { noteId } = req.params;
    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    const existing = await Bookmark.findOne({
      userId: req.user._id,
      noteId,
    });

    if (existing) {
      await existing.deleteOne();
      return res.json({
        bookmarked: false,
        message: 'Removed from bookmarks.',
      });
    }

    await Bookmark.create({
      userId: req.user._id,
      noteId,
    });

    res.status(201).json({
      bookmarked: true,
      message: 'Added to bookmarks.',
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/bookmarks/:noteId
const removeBookmark = async (req, res, next) => {
  try {
    const { noteId } = req.params;
    await Bookmark.findOneAndDelete({
      userId: req.user._id,
      noteId,
    });

    res.json({
      bookmarked: false,
      message: 'Removed from bookmarks.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBookmarks,
  toggleBookmark,
  removeBookmark,
};
