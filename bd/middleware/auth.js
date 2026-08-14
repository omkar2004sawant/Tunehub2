import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

// Protect routes — require valid JWT
export const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Not authorized — no token provided', 401));
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return next(new AppError('Not authorized — user not found', 401));
    }
    req.user = user;
    next();
  } catch {
    return next(new AppError('Not authorized — invalid token', 401));
  }
});

// Restrict to specific roles
export const restrictTo = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('Not authorized — insufficient permissions', 403));
  }
  next();
};

// Optional auth — attach user if token present, but don't block
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  let token;
  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select('-password');
      if (user) req.user = user;
    } catch {
      // ignore — optional
    }
  }
  next();
});
