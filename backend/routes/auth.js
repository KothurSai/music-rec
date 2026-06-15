const express = require('express');
const { body } = require('express-validator');
const {
  signup,
  login,
  refresh,
  logout,
  forgotPassword,
  getProfile,
  updateOnboarding
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/signup',
  [
    body('name', 'Name is required').notEmpty(),
    body('email', 'Valid email is required').isEmail(),
    body('password', 'Password must be at least 6 characters').isLength({ min: 6 })
  ],
  signup
);

router.post(
  '/login',
  [
    body('email', 'Valid email is required').isEmail(),
    body('password', 'Password is required').notEmpty()
  ],
  login
);

router.post('/refresh', refresh);
router.post('/logout', protect, logout);
router.post('/forgot-password', forgotPassword);
router.get('/me', protect, getProfile);
router.put('/onboarding', protect, updateOnboarding);

module.exports = router;
