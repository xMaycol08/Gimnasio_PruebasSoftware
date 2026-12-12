// Middlewares de seguridad de la API (parcial 2): cabeceras, CORS y límite de peticiones.
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');

// La API solo devuelve JSON: no necesita cargar scripts, estilos ni marcos.
const cabeceras = () =>
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'no-referrer' },
    frameguard: { action: 'deny' },
  });

const corsRestringido = (origenes) =>
  cors({
    origin: origenes,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });

const limitador = ({ ventanaMs, maximo }, opciones = {}) =>
  rateLimit({
    windowMs: ventanaMs,
    limit: maximo,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res, _next, config) => {
      res.status(config.statusCode).json({ error: 'Demasiadas peticiones, intenta de nuevo más tarde' });
    },
    ...opciones,
  });

const aplicarSeguridad = (app, config) => {
  app.disable('x-powered-by');
  app.use(cabeceras());
  app.use(corsRestringido(config.corsOrigenes));

  if (config.rateLimit.activo) {
    app.use('/api', limitador(config.rateLimit.general));
    // En el login solo cuentan los intentos fallidos (fuerza bruta).
    app.use('/api/auth/login', limitador(config.rateLimit.login, { skipSuccessfulRequests: true }));
  }
};

module.exports = { aplicarSeguridad };
