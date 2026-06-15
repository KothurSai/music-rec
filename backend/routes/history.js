const express = require('express');
const { getHistory } = require('../controllers/historyController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, getHistory);

module.exports = router;