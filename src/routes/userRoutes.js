const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const userValidator = require('../validators/userValidator');
const auth = require('../middlewares/auth');

router.get('/profile', auth, userController.getProfile);
router.put('/profile', auth, userValidator.updateProfileValidation, userController.updateProfile);
router.put('/password', auth, userValidator.changePasswordValidation, userController.changePassword);
router.get('/games/current', auth, userValidator.paginationValidation, userController.getCurrentGames);
router.get('/games/history', auth, userValidator.paginationValidation, userController.getGameHistory);
router.post('/logout', auth, userController.logout);

module.exports = router;
