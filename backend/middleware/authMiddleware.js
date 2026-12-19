const jwt = require('jsonwebtoken');
const User = require('../models/User');

function extractToken(req) {
  let token = req.cookies?.token;

  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  return token || null;
}

async function resolveAuthenticatedUser(req) {
  const token = extractToken(req);
  if (!token) {
    return { user: null, reason: 'missing' };
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    return { user: null, reason: 'not_found' };
  }

  return { user, reason: null };
}

/**
 * Verifies JWT from HTTP-only cookie (primary) or Bearer Authorization header.
 */
async function protect(req, res, next) {
  try {
    const { user, reason } = await resolveAuthenticatedUser(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        message:
          reason === 'not_found'
            ? 'User account no longer exists.'
            : 'Authentication required. Please log in.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    });
  }
}

/**
 * Attaches req.user if a valid JWT is present, without failing unauthenticated requests.
 */
async function optionalAuth(req, _res, next) {
  try {
    const { user } = await resolveAuthenticatedUser(req);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired tokens for passive session checks
  }
  return next();
}

module.exports = { protect, optionalAuth };
