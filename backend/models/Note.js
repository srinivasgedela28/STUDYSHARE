const mongoose = require('mongoose');
const { DEPARTMENTS } = require('../utils/constants');

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notes title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    subject: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [2, 'Subject must be at least 2 characters'],
      maxlength: [100, 'Subject cannot exceed 100 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      enum: {
        values: DEPARTMENTS,
        message: 'Please select a valid department',
      },
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: [1, 'Semester must be between 1 and 8'],
      max: [8, 'Semester must be between 1 and 8'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1200, 'Description cannot exceed 1200 characters'],
    },
    fileUrl: {
      type: String,
      required: [true, 'PDF file URL is required'],
    },
    fileName: {
      type: String,
      default: 'notes.pdf',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    storageType: {
      type: String,
      enum: ['local', 'cloudinary'],
      default: 'local',
    },
    cloudinaryPublicId: {
      type: String,
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    downloads: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

noteSchema.index({ title: 'text', subject: 'text', description: 'text' });
noteSchema.index({ department: 1, semester: 1, subject: 1 });
noteSchema.index({ createdAt: -1 });
noteSchema.index({ downloads: -1 });

module.exports = mongoose.model('Note', noteSchema);
