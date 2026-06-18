export function errorHandler(err, _req, res, _next) {
  console.error(err);

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource id' });
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: 'A record with this value already exists' });
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    return res.status(400).json({ error: message || 'Validation failed' });
  }

  res.status(500).json({ error: 'Internal server error' });
}
