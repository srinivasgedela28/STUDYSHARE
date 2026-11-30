const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const noteRoutes = require('./routes/noteRoutes');
const bookmarkRoutes = require('./routes/bookmarkRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');
const { DEPARTMENTS, SEMESTERS } = require('./utils/constants');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    frameguard: false,
  })
);

const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const handleHealthCheck = (_req, res) => {
  res.json({
    status: 'ok',
    service: 'StudyShare API',
    departments: DEPARTMENTS,
    semesters: SEMESTERS,
  });
};

app.get('/api/health', handleHealthCheck);
app.get('/health', handleHealthCheck);

// Primary API routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/admin', adminRoutes);

// Fallback aliases in case client requests without /api prefix
app.use('/auth', authRoutes);
app.use('/notes', noteRoutes);
app.use('/bookmarks', bookmarkRoutes);
app.use('/admin', adminRoutes);

// Serve static uploads safely if requested directly
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));

// Catch-all 404 handler that always returns JSON
app.use((req, res) => {
  res.status(404).json({ message: `API endpoint '${req.method} ${req.originalUrl}' not found.` });
});

app.use(errorHandler);

module.exports = app;
