const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { analyze } = require('../controllers/weatherController');

// GET /api/weather/analyze?lat=17.38&lon=78.48
router.get('/analyze', protect, analyze);

module.exports = router;
