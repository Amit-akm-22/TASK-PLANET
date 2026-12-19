const User = require('../models/User');
const { setTokenCookie, clearTokenCookie } = require('../utils/generateToken');

/**
 * POST /api/auth/register
 * Registers a new user, hashes password via pre-save hook, sets HTTP-only cookie.
 */
async function register(req, res, next) {
  try {
    const { name, username, email, password, confirmPassword } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, username, email, and password are required.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsername = String(username).trim().toLowerCase();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existingUser) {
      const conflictMessage =
        existingUser.email === normalizedEmail
          ? 'Email is already registered.'
          : 'Username is already taken.';
      return res.status(409).json({
        success: false,
        message: conflictMessage,
      });
    }

    const user = await User.create({
      name: String(name).trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password: String(password),
    });

    setTokenCookie(res, user._id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates user by email or username and sets HTTP-only JWT cookie.
 */
async function login(req, res, next) {
  try {
    const { identifier, email, username, password } = req.body;
    const rawIdentifier = identifier || email || username;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email/username and password are required.',
      });
    }

    const loginValue = String(rawIdentifier).trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ email: loginValue }, { username: loginValue }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/username or password.',
      });
    }

    const isMatch = await user.matchPassword(String(password));
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/username or password.',
      });
    }

    setTokenCookie(res, user._id);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/session
 * Checks session status without returning 401 when unauthenticated.
 */
async function getSession(req, res) {
  if (!req.user) {
    return res.status(200).json({
      success: true,
      authenticated: false,
      user: null,
    });
  }

  return res.status(200).json({
    success: true,
    authenticated: true,
    user: req.user.toSafeObject ? req.user.toSafeObject() : req.user,
  });
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject ? req.user.toSafeObject() : req.user,
  });
}

/**
 * POST /api/auth/logout
 * Clears authentication cookie.
 */
async function logout(req, res) {
  clearTokenCookie(res);
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

module.exports = {
  register,
  login,
  getSession,
  getMe,
  logout,
};
