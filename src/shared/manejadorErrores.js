const { ErrorApp } = require('./errores');

// Corrección parcial 1: antes un CHECK (23514) o un texto demasiado largo (22001) que llegaba
// desde PostgreSQL terminaba en 500; ahora se traducen aquí, en un solo lugar, a 400.
// Parcial 2: también 22003 (número fuera de rango, p. ej. un id mayor que INTEGER) y 22P02
// (texto que no se puede convertir al tipo de la columna), que antes daban 500.
// Fase 6 (OWASP ZAP): 22021, un texto con el carácter NUL (\u0000) que PostgreSQL no admite.
const ERRORES_BD_VALIDACION = {
  23514: 'Los datos no cumplen una restricción de la base de datos',
  22001: 'Un valor excede la longitud permitida',
  22003: 'Un valor numérico está fuera del rango permitido',
  '22P02': 'Un valor no tiene el formato esperado',
  22021: 'Un texto contiene caracteres no permitidos',
};

const manejadorErrores = (err, _req, res, _next) => {
  if (err instanceof ErrorApp) {
    return res.status(err.estado).json({ error: err.message });
  }
  // JSON mal formado en el cuerpo de la petición
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }
  // Cuerpo más grande que BODY_LIMIT (parcial 2)
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande' });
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
