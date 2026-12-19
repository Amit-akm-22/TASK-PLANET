const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, getSession, getMe, logout } = require('../controllers/authController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/session', optionalAuth, getSession);
router.get('/me', protect, getMe);
router.post('/logout', logout);

module.exports = router;
