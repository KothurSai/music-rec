const { validationResult } = require('express-validator');
const User = require('../models/User');
const { signAccess, signRefresh, verifyRefresh } = require('../utils/jwt');
const logger = require('../utils/logger');
const crypto = require('crypto');

// ── helpers ──────────────────────────────────────────────────
const issueTokens = async (user) => {
  const payload = { id: user._id, email: user.email };
  const access = signAccess(payload);
  const refresh = signRefresh(payload);

  // Store refresh token (keep max 5 sessions)
  user.refreshTokens.push({ token: refresh });
  if (user.refreshTokens.length > 5) user.refreshTokens.shift();
  await user.save({ validateBeforeSave: false });

  return { access, refresh };
};

// ── SIGNUP ───────────────────────────────────────────────────
exports.signup = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const { name, email, password } = req.body;

    const exists = await User.findOne({ email });
    if (exists)
      return res.status(409).json({ message: 'Email already registered' });

    const user = await User.create({ name, email, password });
    const { access, refresh } = await issueTokens(user);

    logger.info(`New user signed up: ${email}`);
    res.status(201).json({
      message: 'Account created',
      user: user.toSafeJSON(),
      accessToken: access,
      refreshToken: refresh
    });
  } catch (err) {
    logger.error('Signup error:', err);
    res.status(500).json({ message: 'Server error during signup' });
  }
};

// ── LOGIN ────────────────────────────────────────────────────
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(422).json({ errors: errors.array() });

  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' });

    if (!user.isActive)
      return res.status(403).json({ message: 'Account is deactivated' });

    const { access, refresh } = await issueTokens(user);

    logger.info(`User logged in: ${email}`);
    res.json({
      user: user.toSafeJSON(),
      accessToken: access,
      refreshToken: refresh
    });
  } catch (err) {
    logger.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// ── REFRESH TOKEN ────────────────────────────────────────────
exports.refresh = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken)
    return res.status(400).json({ message: 'Refresh token required' });

  try {
    const decoded = verifyRefresh(refreshToken);
    const user = await User.findById(decoded.id);

    if (!user) return res.status(401).json({ message: 'User not found' });

    const stored = user.refreshTokens.find(t => t.token === refreshToken);
    if (!stored) return res.status(401).json({ message: 'Refresh token revoked' });

    // Rotate: remove old, issue new pair
    user.refreshTokens = user.refreshTokens.filter(t => t.token !== refreshToken);
    const { access, refresh: newRefresh } = await issueTokens(user);

    res.json({ accessToken: access, refreshToken: newRefresh });
  } catch (err) {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};

// ── LOGOUT ───────────────────────────────────────────────────
exports.logout = async (req, res) => {
  const { refreshToken } = req.body;
  try {
    if (refreshToken && req.user) {
      req.user.refreshTokens = req.user.refreshTokens.filter(
        t => t.token !== refreshToken
      );
      await req.user.save({ validateBeforeSave: false });
    }
    logger.info(`User logged out: ${req.user?.email}`);
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Logout error' });
  }
};

// ── FORGOT PASSWORD (structure only – no email sent) ─────────
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email required' });

  try {
    const user = await User.findOne({ email });
    // Always return 200 to prevent email enumeration
    if (!user) return res.json({ message: 'If that email exists, a reset link was sent.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await user.save({ validateBeforeSave: false });

    logger.info(`Password reset token generated for: ${email} (token: ${resetToken})`);
    // TODO: send email with resetToken
    res.json({ message: 'If that email exists, a reset link was sent.' });
  } catch (err) {
    logger.error('Forgot password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ── PROFILE ──────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
};

// ── ONBOARDING ───────────────────────────────────────────────
exports.updateOnboarding = async (req, res) => {
  const { languages, genres } = req.body;
  try {
    req.user.preferences.languages = languages || [];
    req.user.preferences.genres = genres || [];
    req.user.preferences.onboardingComplete = true;
    await req.user.save({ validateBeforeSave: false });

    res.json({ message: 'Preferences saved', preferences: req.user.preferences });
  } catch (err) {
    res.status(500).json({ message: 'Error saving preferences' });
  }
};
