const { verifyAccess } = require('../utils/jwt');
const User = require('../models/User');
const logger = require('../utils/logger');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer '))
      return res.status(401).json({ message: 'No token provided' });

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccess(token);

    const user = await User.findById(decoded.id).select('-password -refreshTokens');
    if (!user || !user.isActive)
      return res.status(401).json({ message: 'User not found or inactive' });

    req.user = user;
    next();
  } catch (err) {
    logger.warn(`Auth failed: ${err.message}`);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

module.exports = { protect, authenticate: protect };
