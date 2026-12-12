// Auth controller: handles user registration, login, and fetching the current user
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Signs a JWT containing the user's MongoDB ID.
 * The token expires after 1 hour as required.
 */
function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

/**
 * Returns only safe, public user fields (never the password hash).
 */
function formatUser(user) {
  return {
    id: user._id,
    username: user.username,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Creates a new user account and returns a JWT token.
 */
async function register(req, res, next) {
  try {
    const { username, password } = req.body;

    // Check if the username is already taken
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(409).json({ message: 'Username is already taken' });
    }

    // Create the user (password is automatically hashed by the User model's pre-save hook)
    const user = await User.create({ username, password });
    const token = createToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Verifies username and password, then returns a JWT token.
 */
async function login(req, res, next) {
  try {
    const { username, password } = req.body;

    // Explicitly include password because it is hidden by default in the User schema
    const user = await User.findOne({ username }).select('+password');

    // Use the same generic error whether the user or password is wrong
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = createToken(user._id);

    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently logged-in user (populated by authMiddleware).
 */
function getMe(req, res) {
  return res.status(200).json({
    user: formatUser(req.user),
  });
}

module.exports = { register, login, getMe };
