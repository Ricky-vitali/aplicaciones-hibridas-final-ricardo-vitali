import { validationResult } from 'express-validator';

// Ejecuta el resultado de las reglas definidas en src/validations/*.validation.js
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation error',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};
