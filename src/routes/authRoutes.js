const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authValidator = require('../validators/authValidator');

router.post('/register', authValidator.registerValidation, authController.register);
router.post('/login', authValidator.loginValidation, authController.login);

module.exports = router;
