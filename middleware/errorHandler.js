// =============================================
//  MIDDLEWARE — Tratamento Global de Erros
// =============================================

function errorHandler(err, req, res, next) {
  // Log do erro no servidor
  console.error('[%s] ERROR: %s', new Date().toISOString(), err.message);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Erro de validação do Express
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: true,
      message: 'JSON inválido no corpo da requisição.',
    });
  }

  // Erro de payload muito grande
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: true,
      message: 'Envio grande demais. Tente uma foto menor.',
    });
  }

  // Erro personalizado com statusCode
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      error: true,
      message: err.message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // Erro genérico
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    error: true,
    message: statusCode === 500
      ? 'Erro interno do servidor. Tente novamente mais tarde.'
      : err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

/**
 * Classe para erros personalizados com status code
 */
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

module.exports = errorHandler;
module.exports.AppError = AppError;

