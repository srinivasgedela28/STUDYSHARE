const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../middleware/auth');
const { DEPARTMENTS, SEMESTERS } = require('../utils/constants');

const signToken = (userId) => {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, department, semester } = req.body;

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ message: 'Full name is required and must be at least 2 characters.' });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!email || !emailRegex.test(String(email).trim())) {
      return res.status(400).json({ message: 'A valid email address is required.' });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    if (!department || !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ message: 'Please select a valid department from the available options.' });
    }

    const parsedSemester = Number(semester);
    if (!semester || Number.isNaN(parsedSemester) || !SEMESTERS.includes(parsedSemester)) {
      return res.status(400).json({ message: 'Semester must be between 1 and 8.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists. Please sign in instead.' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      department,
      semester: parsedSemester,
      role: 'student',
    });

    const token = signToken(user._id);
    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account has been suspended. Please contact an administrator.',
      });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    res.json({
      message: 'Logged in successfully.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
};

// PATCH /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, department, semester, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters.' });
      }
      user.name = trimmed;
    }

    if (department !== undefined) {
      if (!DEPARTMENTS.includes(department)) {
        return res.status(400).json({ message: 'Please select a valid department.' });
      }
      user.department = department;
    }

    if (semester !== undefined) {
      const parsedSemester = Number(semester);
      if (!SEMESTERS.includes(parsedSemester)) {
        return res.status(400).json({ message: 'Semester must be between 1 and 8.' });
      }
      user.semester = parsedSemester;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res
          .status(400)
          .json({ message: 'Current password is required to set a new password.' });
      }
      const isMatch = await user.comparePassword(String(currentPassword));
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
      if (String(newPassword).length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters.' });
      }
      user.password = String(newPassword);
    }

    await user.save();
    res.json({
      message: 'Profile updated successfully.',
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
};
