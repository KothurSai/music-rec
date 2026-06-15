const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { analyze } = require('../controllers/textController');

// POST /api/text/analyze
router.post('/analyze', protect, analyze);

module.exports = router;
