const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');
const gameValidator = require('../validators/gameValidator');
const auth = require('../middlewares/auth');

router.post('/', auth, gameValidator.createGameValidation, gameController.createGame);
router.get('/', gameValidator.getGamesValidation, gameController.getGames);
router.get('/:id', gameValidator.gameIdValidation, gameController.getGameById);
router.post('/:id/join', auth, gameValidator.gameIdValidation, gameController.joinGame);
router.post('/:id/leave', auth, gameValidator.gameIdValidation, gameController.leaveGame);
router.delete('/:id', auth, gameValidator.gameIdValidation, gameController.cancelGame);

module.exports = router;
