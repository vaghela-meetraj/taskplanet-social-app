const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

/**
 * Post schema stored in the `posts` collection.
 * Likes and comments are embedded directly inside each post document
 * (along with the usernames of everyone who liked or commented)
 * to strictly keep the database to only two collections: `users` and `posts`.
 */
const postSchema = new mongoose.Schema(
  {
    author: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      name: {
        type: String,
        required: true,
        trim: true,
      },
      username: {
        type: String,
        required: true,
        trim: true,
      },
    },
    text: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Post text cannot exceed 1000 characters'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    // Stores usernames of users who liked this post
    likes: {
      type: [String],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      index: true,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'posts',
  }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1, createdAt: -1 });
postSchema.index({ commentsCount: -1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
