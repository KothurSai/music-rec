const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { analyze } = require('../controllers/combineController');

// POST /api/combine
router.post('/', protect, analyze);

module.exports = router;
