// Central error-handling middleware: ensures every API error returns consistent JSON

/**
 * Catches requests to routes that do not exist and forwards a 404 error.
 */
function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/**
 * Global error handler (Express recognizes it by its 4 parameters: err, req, res, next).
 * Converts Mongoose, JWT, and custom errors into consistent JSON responses.
 */
function errorHandler(err, req, res, next) {
  // Default to 500 Internal Server Error if no status code was set
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors;

  // Mongoose invalid ObjectId (for example, /api/tasks/not-a-valid-id)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate unique field (for example, registering an existing username)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `That ${duplicateField} is already taken`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = errors[0]?.message || 'Validation error';
  }

  // Invalid or expired JWT token
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  const response = { message };
  if (errors) {
    response.errors = errors;
  }

  // Only show stack traces during local development, never in production
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = { notFound, errorHandler };
