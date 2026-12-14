// Crea un Error con statusCode para que lo procese error.middleware.js
export const createError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};
