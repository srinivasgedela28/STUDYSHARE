const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load root .env or server/.env
const rootEnv = path.join(__dirname, '..', '.env');
const localEnv = path.join(__dirname, '.env');
if (fs.existsSync(localEnv)) {
  dotenv.config({ path: localEnv });
} else if (fs.existsSync(rootEnv)) {
  dotenv.config({ path: rootEnv });
} else {
  dotenv.config();
}

const connectDB = require('./config/db');
const app = require('./app');
const { seedData } = require('./seed');

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    const { isInMemory } = await connectDB();

    const uploadsDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    if (isInMemory) {
      const seeded = await seedData({ reset: false });
      if (seeded) {
        console.log('Auto-seeded sample PDFs & demo accounts into in-memory MongoDB.');
      }
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`StudyShare backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start StudyShare server:', error.message);
    process.exit(1);
  }
};

startServer();
