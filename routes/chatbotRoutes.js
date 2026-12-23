const router = require('express').Router();
const { chat } = require('../controllers/chatbotController');

// Autentikasi dan pemeriksaan role dilakukan sebelum router dipasang.
router.post('/', chat);

module.exports = router;
