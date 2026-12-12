const multer = require('multer');

const notFound = (req, res, next) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

const errorHandler = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'An attachment exceeds the 5 MB limit'
      : 'Attachment upload is invalid';
    return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ success: false, message });
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0] || 'Field';
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  const statusCode = error.statusCode || error.status || 500;
  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error' : error.message
  });
};

module.exports = { notFound, errorHandler };
