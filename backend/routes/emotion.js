const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { analyze } = require('../controllers/emotionController');

// POST /api/emotion/analyze
// Body: { frames: [{emotion: string, score: number}] }
router.post('/analyze', protect, analyze);

module.exports = router;
