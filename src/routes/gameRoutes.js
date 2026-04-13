const express = require('express');
const { validateCreateGame, createGame, getGames, getGameById, joinGame } = require('../controllers/gameController');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, validateCreateGame, createGame);
router.get('/', auth, getGames);
router.get('/:id', auth, getGameById);
router.post('/:id/join', auth, joinGame);

module.exports = router;
