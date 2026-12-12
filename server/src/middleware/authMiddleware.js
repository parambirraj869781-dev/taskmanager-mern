// Auth middleware: protects private routes by verifying the JWT access token
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Checks the "Authorization: Bearer <token>" header.
 * If valid, attaches the logged-in user to req.user and calls next().
 * Otherwise returns HTTP 401 Unauthorized.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    // 1. Make sure the Authorization header exists and starts with "Bearer "
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized. No token provided.' });
    }

    // 2. Extract the token string after "Bearer "
    const token = authHeader.split(' ')[1];

    // 3. Verify the token signature and expiration using our secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Find the user in MongoDB (password is excluded by default in the User model)
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Not authorized. User no longer exists.' });
    }

    // 5. Attach user to the request object so controllers know who is logged in
    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Not authorized. Invalid token.' });
  }
}

module.exports = { protect };
