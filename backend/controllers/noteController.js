const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Note = require('../models/Note');
const Bookmark = require('../models/Bookmark');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { validatePdfMagicBytes } = require('../middleware/upload');
const { DEPARTMENTS, SEMESTERS } = require('../utils/constants');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const ensureUploadsDir = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

const attachBookmarkFlags = async (notes, userId) => {
  if (!userId || !notes.length) {
    return notes.map((n) => ({
      ...(n.toObject ? n.toObject() : n),
      isBookmarked: false,
    }));
  }

  const noteIds = notes.map((n) => n._id);
  const bookmarks = await Bookmark.find({
    userId,
    noteId: { $in: noteIds },
  }).select('noteId');

  const bookmarkedSet = new Set(bookmarks.map((b) => String(b.noteId)));

  return notes.map((n) => {
    const obj = n.toObject ? n.toObject() : n;
    return {
      ...obj,
      isBookmarked: bookmarkedSet.has(String(obj._id)),
    };
  });
};

const uploadBufferToCloudinary = (buffer, originalName) => {
  return new Promise((resolve, reject) => {
    const safeBase = path
      .basename(originalName || 'notes', '.pdf')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'studyshare/notes',
        resource_type: 'raw',
        public_id: `${safeBase}_${Date.now()}`,
        format: 'pdf',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(buffer);
  });
};

const removeStoredFile = async (note) => {
  try {
    if (note.storageType === 'cloudinary' && note.cloudinaryPublicId && isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(note.cloudinaryPublicId, { resource_type: 'raw' });
    } else if (note.storageType === 'local' && note.fileUrl) {
      const relative = note.fileUrl.replace(/^\/+/, '');
      const fullPath = path.resolve(__dirname, '..', relative);
      const resolvedUploads = path.resolve(UPLOADS_DIR);
      if (fullPath.startsWith(resolvedUploads) && fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }
  } catch (err) {
    console.warn('Warning: failed to remove stored file:', err.message);
  }
};

// GET /api/notes/meta
const getNotesMeta = async (req, res, next) => {
  try {
    const [totalNotes, popularSubjects, recentNotesRaw, mostPopularRaw, distinctSubjects] =
      await Promise.all([
        Note.countDocuments(),
        Note.aggregate([
          {
            $group: {
              _id: '$subject',
              count: { $sum: 1 },
              totalDownloads: { $sum: '$downloads' },
              department: { $first: '$department' },
            },
          },
          { $sort: { count: -1, totalDownloads: -1 } },
          { $limit: 8 },
          {
            $project: {
              _id: 0,
              subject: '$_id',
              count: 1,
              totalDownloads: 1,
              department: 1,
            },
          },
        ]),
        Note.find()
          .sort({ createdAt: -1 })
          .limit(6)
          .populate('uploadedBy', 'name department semester'),
        Note.find()
          .sort({ downloads: -1, createdAt: -1 })
          .limit(6)
          .populate('uploadedBy', 'name department semester'),
        Note.distinct('subject'),
      ]);

    const userId = req.user ? req.user._id : null;
    const [recentNotes, mostPopularNotes] = await Promise.all([
      attachBookmarkFlags(recentNotesRaw, userId),
      attachBookmarkFlags(mostPopularRaw, userId),
    ]);

    res.json({
      totalNotes,
      popularSubjects,
      recentNotes,
      mostPopularNotes,
      subjects: distinctSubjects.sort((a, b) => a.localeCompare(b)),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/notes
const getNotes = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      semester = '',
      subject = '',
      sort = 'newest',
      limit = 50,
    } = req.query;

    const query = {};

    if (department && department !== 'all') {
      query.department = department;
    }

    if (semester && semester !== 'all') {
      const semNum = Number(semester);
      if (!Number.isNaN(semNum)) {
        query.semester = semNum;
      }
    }

    if (subject && subject !== 'all') {
      query.subject = { $regex: new RegExp(`^${subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ title: regex }, { subject: regex }, { description: regex }];
    }

    const sortOption =
      sort === 'popular' ? { downloads: -1, createdAt: -1 } : { createdAt: -1 };

    const parsedLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);

    const notesRaw = await Note.find(query)
      .sort(sortOption)
      .limit(parsedLimit)
      .populate('uploadedBy', 'name department semester');

    const notes = await attachBookmarkFlags(notesRaw, req.user ? req.user._id : null);

    res.json({
      notes,
      total: notes.length,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/notes/my
const getMyNotes = async (req, res, next) => {
  try {
    const notes = await Note.find({ uploadedBy: req.user._id })
      .sort({ createdAt: -1 })
      .populate('uploadedBy', 'name department semester');

    const totalDownloads = notes.reduce((acc, n) => acc + (n.downloads || 0), 0);

    res.json({
      notes,
      stats: {
        totalUploads: notes.length,
        totalDownloads,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/notes/:id
const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id).populate(
      'uploadedBy',
      'name department semester'
    );

    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    const [enriched] = await attachBookmarkFlags([note], req.user ? req.user._id : null);
    res.json({ note: enriched });
  } catch (error) {
    next(error);
  }
};

// POST /api/notes
const createNote = async (req, res, next) => {
  try {
    const { title, subject, department, semester, description } = req.body;

    if (!title || !subject || !department || !semester || !description) {
      return res.status(400).json({ message: 'All note fields are required.' });
    }

    if (!DEPARTMENTS.includes(department)) {
      return res.status(400).json({ message: 'Please select a valid department.' });
    }

    const parsedSemester = Number(semester);
    if (!SEMESTERS.includes(parsedSemester)) {
      return res.status(400).json({ message: 'Semester must be between 1 and 8.' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a valid PDF file.' });
    }

    if (!validatePdfMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        message: 'Uploaded file is not a valid PDF document.',
      });
    }

    let fileUrl = '';
    let storageType = 'local';
    let cloudinaryPublicId = null;

    if (isCloudinaryConfigured()) {
      const result = await uploadBufferToCloudinary(req.file.buffer, req.file.originalname);
      fileUrl = result.secure_url;
      storageType = 'cloudinary';
      cloudinaryPublicId = result.public_id;
    } else {
      ensureUploadsDir();
      const uniqueName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}.pdf`;
      const targetPath = path.join(UPLOADS_DIR, uniqueName);
      fs.writeFileSync(targetPath, req.file.buffer);
      fileUrl = `/uploads/${uniqueName}`;
      storageType = 'local';
    }

    const note = await Note.create({
      title: String(title).trim(),
      subject: String(subject).trim(),
      department,
      semester: parsedSemester,
      description: String(description).trim(),
      fileUrl,
      fileName: req.file.originalname || 'notes.pdf',
      fileSize: req.file.size,
      storageType,
      cloudinaryPublicId,
      uploadedBy: req.user._id,
    });

    await note.populate('uploadedBy', 'name department semester');

    res.status(201).json({
      message: 'Notes uploaded successfully!',
      note,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notes/:id
const updateNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    const isOwner = String(note.uploadedBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to edit this note.' });
    }

    const { title, subject, department, semester, description } = req.body;

    if (description !== undefined) {
      const trimmedDesc = String(description).trim();
      if (trimmedDesc.length < 10) {
        return res
          .status(400)
          .json({ message: 'Description must be at least 10 characters long.' });
      }
      note.description = trimmedDesc;
    }

    if (title !== undefined) {
      const trimmedTitle = String(title).trim();
      if (trimmedTitle.length < 3) {
        return res.status(400).json({ message: 'Title must be at least 3 characters long.' });
      }
      note.title = trimmedTitle;
    }

    if (subject !== undefined) {
      const trimmedSubj = String(subject).trim();
      if (trimmedSubj.length < 2) {
        return res.status(400).json({ message: 'Subject must be at least 2 characters long.' });
      }
      note.subject = trimmedSubj;
    }

    if (department !== undefined) {
      if (!DEPARTMENTS.includes(department)) {
        return res.status(400).json({ message: 'Please select a valid department.' });
      }
      note.department = department;
    }

    if (semester !== undefined) {
      const parsedSemester = Number(semester);
      if (!SEMESTERS.includes(parsedSemester)) {
        return res.status(400).json({ message: 'Semester must be between 1 and 8.' });
      }
      note.semester = parsedSemester;
    }

    await note.save();
    await note.populate('uploadedBy', 'name department semester');

    res.json({
      message: 'Note updated successfully.',
      note,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/notes/:id
const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    const isOwner = String(note.uploadedBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to delete this note.' });
    }

    await Promise.all([
      Bookmark.deleteMany({ noteId: note._id }),
      removeStoredFile(note),
      note.deleteOne(),
    ]);

    res.json({ message: 'Note deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/notes/:id/file?mode=preview|download
const serveNoteFile = async (req, res, next) => {
  try {
    const mode = req.query.mode === 'download' ? 'download' : 'preview';
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found.' });
    }

    if (mode === 'download') {
      await Note.findByIdAndUpdate(note._id, { $inc: { downloads: 1 } });
    }

    const safeFileName = (note.fileName || `${note.title}.pdf`)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/\.pdf$/i, '') + '.pdf';

    if (note.storageType === 'cloudinary' || /^https?:\/\//i.test(note.fileUrl)) {
      const upstream = await fetch(note.fileUrl);
      if (!upstream.ok) {
        return res.status(502).json({ message: 'Failed to retrieve PDF from cloud storage.' });
      }
      const arrayBuffer = await upstream.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `${mode === 'download' ? 'attachment' : 'inline'}; filename="${safeFileName}"`
      );
      return res.send(buffer);
    }

    const relative = note.fileUrl.replace(/^\/+/, '');
    const filePath = path.resolve(__dirname, '..', relative);
    const resolvedUploads = path.resolve(UPLOADS_DIR);

    if (!filePath.startsWith(resolvedUploads) || !fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF file not found on server storage.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${mode === 'download' ? 'attachment' : 'inline'}; filename="${safeFileName}"`
    );
    return res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotesMeta,
  getNotes,
  getMyNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  serveNoteFile,
  removeStoredFile,
};
