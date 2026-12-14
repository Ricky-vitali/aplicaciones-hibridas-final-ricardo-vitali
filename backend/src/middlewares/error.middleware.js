// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ message: `${field} already exists` });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  const status = err.statusCode || 500;
  // Solo se loguean los errores inesperados; los 4xx son respuestas controladas.
  if (status >= 500) console.error(err.stack);

  res.status(status).json({
    message: err.message || 'Internal server error',
  });
};
