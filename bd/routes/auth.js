import { Router } from 'express';
import {
  signup,
  verifyEmail,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  signupValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  changePasswordValidator,
} from '../validators/authValidators.js';

const router = Router();

// POST /api/auth/signup — create account, sends verification email
router.post('/signup', signupValidator, validate, signup);

// POST /api/auth/verify-email — verify email with token from email
router.post('/verify-email', verifyEmail);

// POST /api/auth/login — sign in with email + password
router.post('/login', loginValidator, validate, login);

// POST /api/auth/logout — clear auth cookie
router.post('/logout', logout);

// GET /api/auth/me — get current authenticated user
router.get('/me', protect, getMe);

// POST /api/auth/forgot-password — request password reset email
router.post('/forgot-password', forgotPasswordValidator, validate, forgotPassword);

// POST /api/auth/reset-password — reset password with token
router.post('/reset-password', resetPasswordValidator, validate, resetPassword);

// PATCH /api/auth/change-password — change password while logged in
router.patch('/change-password', protect, changePasswordValidator, validate, changePassword);

export default router;
