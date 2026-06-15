const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { recommend, feedback } = require('../controllers/spotifyController');

// GET  /api/spotify/recommendations?mood=joy&count=10
router.get('/recommendations', protect, recommend);

// POST /api/spotify/feedback
router.post('/feedback', protect, feedback);

module.exports = router;
