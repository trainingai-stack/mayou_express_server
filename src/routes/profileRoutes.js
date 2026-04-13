const express = require('express');
const { getProfile, getMyGames, getCurrentGames, getGameHistory, logout } = require('../controllers/profileController');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, getProfile);
router.get('/games', auth, getMyGames);
router.get('/games/current', auth, getCurrentGames);
router.get('/games/history', auth, getGameHistory);
router.post('/logout', auth, logout);

module.exports = router;
