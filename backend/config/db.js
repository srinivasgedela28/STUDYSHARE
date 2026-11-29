const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/studyshare';
  const forceInMemory = process.env.USE_IN_MEMORY_DB === 'true';

  if (!forceInMemory) {
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return { conn, isInMemory: false };
    } catch (error) {
      if (process.env.NODE_ENV === 'production') {
        console.error(`MongoDB connection failed: ${error.message}`);
        throw error;
      }
      console.warn(
        `Could not connect to MongoDB at ${mongoUri} (${error.message}). Falling back to in-memory MongoDB for local development...`
      );
    }
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'studyshare' },
  });
  const memUri = memoryServer.getUri();
  const conn = await mongoose.connect(memUri);
  console.log(`In-Memory MongoDB connected: ${memUri}`);
  return { conn, isInMemory: true };
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
