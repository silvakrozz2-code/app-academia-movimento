// =============================================
//  MIDDLEWARE — Resultado da validação (express-validator)
// =============================================

const { validationResult } = require('express-validator');

function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ campo: e.path, message: e.msg }));
  return res.status(400).json({
    error: true,
    statusCode: 400,
    message: errors[0].message, // o client mostra esta mensagem no toast
    errors,
  });
}

module.exports = { handleValidation };
