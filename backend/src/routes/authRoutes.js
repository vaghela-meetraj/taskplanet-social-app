const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { getEmailTypoSuggestion } = require('../utils/emailTypoCheck');

const router = express.Router();

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt,
  };
}

function deriveUsername(name, email) {
  const base = (name || email.split('@')[0] || 'user')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 16);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || 'user'}${suffix}`;
}

/**
 * POST /api/auth/signup
 * Registers a new user in the `users` collection and returns a JWT token.
 */
router.post('/signup', async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    if (String(password).trim().length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 non-whitespace characters.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const suggestedEmail = getEmailTypoSuggestion(normalizedEmail);
    if (suggestedEmail) {
      return res.status(400).json({
        message: `Possible email typo detected. Did you mean ${suggestedEmail}?`,
      });
    }

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const cleanName = (name && String(name).trim()) || normalizedEmail.split('@')[0];
    let cleanUsername = username
      ? String(username).trim().toLowerCase().replace(/^@+/, '')
      : deriveUsername(cleanName, normalizedEmail);

    const existingUsername = await User.findOne({ username: cleanUsername });
    if (existingUsername) {
      if (username) {
        return res.status(409).json({ message: 'That username is already taken.' });
      }
      cleanUsername = deriveUsername(cleanName, normalizedEmail);
    }

    const user = await User.create({
      name: cleanName,
      username: cleanUsername,
      email: normalizedEmail,
      password: String(password),
    });

    const token = signToken(user._id);
    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Invalid signup data.';
      return res.status(400).json({ message: firstMsg });
    }
    next(err);
  }
});

/**
 * POST /api/auth/login
 * Authenticates an existing user by email and password.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    if (String(password).trim().length < 6) {
      return res.status(400).json({
        message: 'Password must contain at least 6 non-whitespace characters.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
router.get('/me', protect, (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
