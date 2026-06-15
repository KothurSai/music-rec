const express = require('express');
const { generate } = require('../controllers/playlistController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/generate', authenticate, generate);

module.exports = router;