// Centralized API response helpers

export function sendSuccess(res, data = {}, statusCode = 200, message = 'Success') {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(res, statusCode = 500, message = 'Server Error', errors = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
}
