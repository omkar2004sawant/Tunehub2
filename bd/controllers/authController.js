import crypto from 'crypto';
import User from '../models/User.js';
import { generateToken } from '../utils/jwt.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendEmail } from '../services/emailService.js';
import config from '../config/index.js';

const signToken = (userId) => generateToken(userId);

const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
    maxAge: config.jwt.cookieExpiresIn * 24 * 60 * 60 * 1000,
  });
};

const createSendAuthResponse = (res, user, statusCode = 200, message = 'Success') => {
  const token = signToken(user._id);
  setTokenCookie(res, token);

  res.status(statusCode).json({
    success: true,
    message,
    data: {
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar,
        bio: user.bio,
        role: user.role,
        isVerified: user.isVerified,
        followers: user.followers,
        following: user.following,
        createdAt: user.createdAt,
      },
    },
  });
};

// POST /api/auth/signup
export const signup = asyncHandler(async (req, res) => {
  const { username, email, password, displayName } = req.body;

  const existing = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username }],
  });
  if (existing) {
    const field = existing.email === email.toLowerCase() ? 'email' : 'username';
    throw new AppError(`An account with this ${field} already exists`, 409);
  }

  const user = await User.create({
    username,
    email,
    password,
    displayName: displayName || username,
  });

  // Generate email verification token
  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  // Send verification email (non-blocking — don't fail signup if email fails)
  try {
    const verifyUrl = `${config.clientUrl}/verify-email?token=${verificationToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Welcome to TuneHub — Verify your email',
      text: `Welcome to TuneHub! Please verify your email by clicking the link below:\n\n${verifyUrl}\n\nThis link expires in 24 hours.`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #ef4444;">Welcome to TuneHub!</h2>
          <p>Hi ${user.username},</p>
          <p>Please verify your email address to activate your account:</p>
          <a href="${verifyUrl}" style="display: inline-block; background: #ef4444; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; margin: 16px 0;">Verify Email</a>
          <p style="color: #888; font-size: 13px;">This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
        </div>
      `,
    });
  } catch (err) {
    console.error('[Auth] Verification email failed:', err.message);
    // Don't fail the signup, but flag it
  }

  createSendAuthResponse(res, user, 201, 'Account created! Check your email to verify your account.');
});

// POST /api/auth/verify-email
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw new AppError('Verification token is required', 400);

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    verificationToken: hashedToken,
    verificationTokenExpires: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError('Invalid or expired verification token', 400);
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Email verified successfully! You can now sign in.',
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Please provide email and password', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Incorrect email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact support.', 403);
  }

  createSendAuthResponse(res, user, 200, 'Login successful');
});

// POST /api/auth/logout
export const logout = asyncHandler(async (_req, res) => {
  res.cookie('token', 'none', {
    httpOnly: true,
    expires: new Date(Date.now() + 10 * 1000),
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authenticated',
    data: {
      user: {
        id: req.user._id,
        username: req.user.username,
        email: req.user.email,
        displayName: req.user.displayName,
        avatar: req.user.avatar,
        bio: req.user.bio,
        role: req.user.role,
        isVerified: req.user.isVerified,
        followers: req.user.followers,
        following: req.user.following,
        createdAt: req.user.createdAt,
      },
    },
  });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new AppError('Please provide your email', 400);

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Don't leak which emails exist
    return res.status(200).json({
      success: true,
      message: 'If an account with that email exists, a reset link has been sent.',
    });
  }

  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  try {
    const resetUrl = `${config.clientUrl}/reset-password?token=${resetToken}`;
    await sendEmail({
      to: user.email,
      subject: 'TuneHub — Password Reset',
      text: `You requested a password reset. Click the link below to set a new password:\n\n${resetUrl}\n\nThis link expires in 10 minutes. If you didn't request this, you can ignore this email.`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #ef4444;">Password Reset</h2>
          <p>Hi ${user.username},</p>
          <p>You requested a password reset. Click below to set a new password:</p>
          <a href="${resetUrl}" style="display: inline-block; background: #ef4444; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; margin: 16px 0;">Reset Password</a>
          <p style="color: #888; font-size: 13px;">This link expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    throw new AppError('There was an error sending the email. Try again later.', 500);
  }

  res.status(200).json({
    success: true,
    message: 'If an account with that email exists, a reset link has been sent.',
  });
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    throw new AppError('Token and new password are required', 400);
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError('Invalid or expired reset token', 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.passwordChangedAt = new Date();
  await user.save();

  createSendAuthResponse(res, user, 200, 'Password reset successfully');
});

// PATCH /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required', 400);
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Your current password is incorrect', 401);
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
  });
});
