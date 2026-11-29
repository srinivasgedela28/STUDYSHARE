const User = require('../models/User');
const Note = require('../models/Note');
const Bookmark = require('../models/Bookmark');
const { removeStoredFile } = require('./noteController');

// GET /api/admin/stats
const getAdminStats = async (_req, res, next) => {
  try {
    const [totalStudents, totalAdmins, totalNotes, downloadAgg, departmentStats] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'admin' }),
      Note.countDocuments(),
      Note.aggregate([
        {
          $group: {
            _id: null,
            totalDownloads: { $sum: '$downloads' },
          },
        },
      ]),
      Note.aggregate([
        {
          $group: {
            _id: '$department',
            notesCount: { $sum: 1 },
            downloads: { $sum: '$downloads' },
          },
        },
        { $sort: { notesCount: -1 } },
      ]),
    ]);

    res.json({
      stats: {
        totalStudents,
        totalAdmins,
        totalNotes,
        totalDownloads: downloadAgg[0]?.totalDownloads || 0,
      },
      departmentStats,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users
const getAllUsers = async (req, res, next) => {
  try {
    const { search = '', role = '' } = req.query;
    const query = {};

    if (role && role !== 'all') {
      query.role = role;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const [users, uploadCounts] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }),
      Note.aggregate([
        {
          $group: {
            _id: '$uploadedBy',
            count: { $sum: 1 },
            downloads: { $sum: '$downloads' },
          },
        },
      ]),
    ]);

    const countMap = new Map(
      uploadCounts.map((item) => [
        String(item._id),
        { uploadsCount: item.count, totalDownloads: item.downloads },
      ])
    );

    const formatted = users.map((u) => {
      const extra = countMap.get(String(u._id)) || { uploadsCount: 0, totalDownloads: 0 };
      return {
        ...u.toSafeJSON(),
        ...extra,
      };
    });

    res.json({ users: formatted });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id
const updateUserAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive, role } = req.body;

    if (String(id) === String(req.user._id)) {
      return res
        .status(400)
        .json({ message: 'You cannot change your own active status or admin role.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    if (role && ['student', 'admin'].includes(role)) {
      user.role = role;
    }

    await user.save();

    res.json({
      message: 'User account updated successfully.',
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/users/:id
const deleteUserAccount = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (String(id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const userNotes = await Note.find({ uploadedBy: user._id });
    for (const note of userNotes) {
      await Bookmark.deleteMany({ noteId: note._id });
      await removeStoredFile(note);
      await note.deleteOne();
    }

    await Promise.all([Bookmark.deleteMany({ userId: user._id }), user.deleteOne()]);

    res.json({ message: 'User account and associated notes deleted.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/notes
const getAllNotesForModeration = async (req, res, next) => {
  try {
    const { search = '', department = '' } = req.query;
    const query = {};

    if (department && department !== 'all') {
      query.department = department;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ title: regex }, { subject: regex }, { description: regex }];
    }

    const notes = await Note.find(query)
      .sort({ createdAt: -1 })
      .populate('uploadedBy', 'name email department semester');

    res.json({ notes });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/notes/:id
const deleteNoteAsAdmin = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    await Promise.all([
      Bookmark.deleteMany({ noteId: note._id }),
      removeStoredFile(note),
      note.deleteOne(),
    ]);

    res.json({ message: 'Note removed during moderation.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  updateUserAccount,
  deleteUserAccount,
  getAllNotesForModeration,
  deleteNoteAsAdmin,
};
