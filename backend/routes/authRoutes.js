const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/authController');

// middleware to handle validation result
function validate(req, res, next) {
	const errors = validationResult(req);
	if (!errors.isEmpty()) return res.status(400).json({ message: errors.array().map(e => e.msg).join(', ') });
	next();
}

router.post('/register', [
	body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
	body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
	body('name').optional().trim().escape()
], validate, authController.register);

router.post('/login', [
	body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
	body('password').exists().withMessage('Password is required')
], validate, authController.login);

router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

router.post('/forgot', [
	body('email').isEmail().withMessage('Valid email required').normalizeEmail()
], validate, authController.forgotPassword);

router.post('/reset', [
	body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
	body('token').exists().withMessage('Token required'),
	body('newPassword').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
	body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], validate, authController.resetPassword);

module.exports = router;
