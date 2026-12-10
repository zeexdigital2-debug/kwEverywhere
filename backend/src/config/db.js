const mongoose = require('mongoose');
const env = require('./env');

let connectPromise = null;
let lastFailAt = 0;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;

  // On Vercel or production, skip attempting local MongoDB if no MONGODB_URI is supplied
  if (!process.env.MONGODB_URI && (process.env.VERCEL || process.env.NODE_ENV === 'production')) {
    console.log('[MongoDB]: Running in serverless mode with in-memory fallback state.');
    return;
  }

  if (Date.now() - lastFailAt < 30000) return;

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000
      })
      .then((conn) => {
        connectPromise = null;
        lastFailAt = 0;
        console.log(`[MongoDB Connected]: ${conn.connection.host}`);
        return conn;
      })
      .catch((error) => {
        connectPromise = null;
        lastFailAt = Date.now();
        console.warn(`[MongoDB Notice]: Could not connect (${error.message}). Running with in-memory fallback state.`);
      });
  }

  return connectPromise;
};

module.exports = connectDB;
