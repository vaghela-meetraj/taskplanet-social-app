const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');

const router = express.Router();

const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

function isValidImageSource(value) {
  if (!value) return true;
  if (SAFE_DATA_IMAGE_REGEX.test(value)) return true;
  if (/\s/.test(value)) return false;

  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

/**
 * GET /api/posts
 * Public paginated feed of posts with sort options:
 * - latest (default)
 * - most_liked
 * - most_commented
 */
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const sortKey = String(req.query.sort || 'latest');
    const usernameFilter = req.query.username ? String(req.query.username).trim().toLowerCase() : '';

    const filter = usernameFilter ? { 'author.username': usernameFilter } : {};

    let sortOption = { createdAt: -1 };
    if (sortKey === 'most_liked') {
      sortOption = { likesCount: -1, createdAt: -1 };
    } else if (sortKey === 'most_commented') {
      sortOption = { commentsCount: -1, createdAt: -1 };
    }

    const skip = (page - 1) * limit;

    const [posts, totalPosts] = await Promise.all([
      Post.find(filter).sort(sortOption).skip(skip).limit(limit).lean(),
      Post.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalPosts / limit));

    return res.json({
      posts,
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/posts
 * Creates a new post containing text, image, or both.
 */
router.post('/', protect, async (req, res, next) => {
  try {
    const text = req.body.text ? String(req.body.text).trim() : '';
    const imageUrl = req.body.imageUrl ? String(req.body.imageUrl).trim() : '';

    if (!text && !imageUrl) {
      return res.status(400).json({ message: 'Please provide post text, an image, or both.' });
    }

    if (imageUrl && !isValidImageSource(imageUrl)) {
      return res.status(400).json({
        message: 'Invalid image format. Upload a PNG/JPG/WEBP/GIF image or provide a valid http(s) URL.',
      });
    }

    const post = await Post.create({
      author: {
        userId: req.user._id,
        name: req.user.name,
        username: req.user.username,
      },
      text,
      imageUrl,
    });

    return res.status(201).json({ post });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Invalid post data.';
      return res.status(400).json({ message: firstMsg });
    }
    next(err);
  }
});

/**
 * POST /api/posts/:id/like
 * Atomically toggles the authenticated user's username in the post's `likes` array
 * so concurrent likes from multiple users never lose updates or desync `likesCount`.
 */
router.post('/:id/like', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const username = req.user.username;

    // 1. Try atomic unlike if the user already liked this post
    let updated = await Post.findOneAndUpdate(
      { _id: id, likes: username },
      { $pull: { likes: username }, $inc: { likesCount: -1 } },
      { new: true }
    );

    let liked = false;

    // 2. Otherwise try atomic like if the user has not liked it yet
    if (!updated) {
      updated = await Post.findOneAndUpdate(
        { _id: id, likes: { $ne: username } },
        { $addToSet: { likes: username }, $inc: { likesCount: 1 } },
        { new: true }
      );
      liked = true;
    }

    // 3. Handle missing post or simultaneous double-tap from the exact same user
    if (!updated) {
      const existing = await Post.findById(id);
      if (!existing) {
        return res.status(404).json({ message: 'Post not found.' });
      }
      return res.json({
        postId: existing._id,
        likes: existing.likes,
        likesCount: existing.likes.length,
        liked: existing.likes.includes(username),
      });
    }

    return res.json({
      postId: updated._id,
      likes: updated.likes,
      likesCount: updated.likes.length,
      liked,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/posts/:id/comment
 * Atomically appends a comment with the authenticated user's username
 * so concurrent comments never lose updates or desync `commentsCount`.
 */
router.post('/:id/comment', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const text = req.body.text ? String(req.body.text).trim() : '';
    if (!text) {
      return res.status(400).json({ message: 'Comment cannot be empty.' });
    }

    if (text.length > 500) {
      return res.status(400).json({ message: 'Comment cannot exceed 500 characters.' });
    }

    const newComment = {
      userId: req.user._id,
      name: req.user.name,
      username: req.user.username,
      text,
      createdAt: new Date(),
    };

    const updated = await Post.findByIdAndUpdate(
      id,
      {
        $push: { comments: newComment },
        $inc: { commentsCount: 1 },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const savedComment = updated.comments[updated.comments.length - 1];

    return res.status(201).json({
      postId: updated._id,
      comment: savedComment,
      comments: updated.comments,
      commentsCount: updated.comments.length,
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Invalid comment.';
      return res.status(400).json({ message: firstMsg });
    }
    next(err);
  }
});

/**
 * DELETE /api/posts/:id
 * Allows the post author to delete their own post.
 */
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (String(post.author.userId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }

    await post.deleteOne();
    return res.json({ message: 'Post deleted.', postId: id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
