const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas (or local MongoDB) using MONGODB_URI.
 * Uses only two collections in the database: `users` and `posts`.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri === 'your_mongodb_atlas_connection_string_here') {
    throw new Error(
      'MONGODB_URI is not configured. Please add your MongoDB Atlas connection string in backend/.env'
    );
  }

  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

module.exports = connectDB;
