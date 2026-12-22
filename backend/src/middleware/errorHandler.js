function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  if (err.code === 'P2002') {
    const fields = err.meta?.target?.join(', ') || 'field';
    return res.status(409).json({ message: `A record with this ${fields} already exists.` });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ message: 'Requested record was not found.' });
  }
  if (err.name === 'MulterError') {
    return res.status(400).json({ message: `File upload error: ${err.message}` });
  }
  const status = err.status || err.statusCode || 500;
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'An unexpected server error occurred.'
    : (err.message || 'Internal server error');
  if (status >= 500) {
    console.error('[API Error]', err);
  }
  res.status(status).json({ message });
}

module.exports = { notFoundHandler, errorHandler };
