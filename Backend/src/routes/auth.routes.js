const { Router } = require('express');
const { register, login } = require('../controllers/auth.controller');
const {
  requestPasswordReset,
  resetPassword,
} = require('../controllers/passwordReset.controller');

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', requestPasswordReset);
router.post('/reset-password', resetPassword);

module.exports = router;
