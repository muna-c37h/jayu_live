import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jayu_db';

  try {
    console.log(`[Database] Attempting connection to MongoDB at: ${uri}`);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 1500,
    });
    console.log(`[Database] MongoDB Connected Successfully: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.warn(`[Database] Real MongoDB connection was not established (${err.message}).`);
    console.warn(`[Database] Operating in Standalone In-Memory Mode with pre-seeded demo accounts.`);
    return null;
  }
};

export const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
