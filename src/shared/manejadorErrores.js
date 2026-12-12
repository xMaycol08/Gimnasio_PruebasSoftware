const { ErrorApp } = require('./errores');

// Corrección parcial 1: antes un CHECK (23514) o un texto demasiado largo (22001) que llegaba
// desde PostgreSQL terminaba en 500; ahora se traducen aquí, en un solo lugar, a 400.
const ERRORES_BD_VALIDACION = {
  23514: 'Los datos no cumplen una restricción de la base de datos',
  22001: 'Un valor excede la longitud permitida',
};

const manejadorErrores = (err, _req, res, _next) => {
  if (err instanceof ErrorApp) {
    return res.status(err.estado).json({ error: err.message });
  }
  // JSON mal formado en el cuerpo de la petición
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }
  // Errores de PostgreSQL que en realidad son datos de entrada inválidos
  if (Object.hasOwn(ERRORES_BD_VALIDACION, err.code)) {
    return res.status(400).json({ error: ERRORES_BD_VALIDACION[err.code] });
  }
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor' });
};

const noEncontrado = (req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
};

module.exports = { manejadorErrores, noEncontrado };
