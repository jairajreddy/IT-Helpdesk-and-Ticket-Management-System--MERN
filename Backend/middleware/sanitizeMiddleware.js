const hasUnsafeKey = (value) => {
  if (!value || typeof value !== 'object') return false;

  return Object.keys(value).some((key) => (
    key.startsWith('$')
    || key.includes('.')
    || hasUnsafeKey(value[key])
  ));
};

const sanitizeMiddleware = (req, res, next) => {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.query) || hasUnsafeKey(req.params)) {
    return res.status(400).json({
      success: false,
      message: 'Request contains unsupported query operators or field names'
    });
  }
  next();
};

module.exports = sanitizeMiddleware;
