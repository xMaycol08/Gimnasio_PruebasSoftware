const express = require('express');
const db = require('./config/db');
const { leerConfiguracion } = require('./config/seguridad');
const cargarModulos = require('./cargarModulos');
const asyncHandler = require('./shared/asyncHandler');
const { aplicarSeguridad } = require('./shared/seguridad');
const { manejadorErrores, noEncontrado } = require('./shared/manejadorErrores');
const { autenticar } = require('./modules/auth/auth.middleware');
const { validarConfiguracionToken } = require('./modules/auth/auth.token');
const { zonaNegocio } = require('./shared/fechas');

const crearApp = ({ directorioModulos } = {}) => {
  // Parcial 2: sin JWT_SECRET la API no arranca (falla al inicio y no en cada petición).
  validarConfiguracionToken();
  // Fase 7: una APP_TZ inválida también detiene el arranque (la usa la fecha de negocio).
  zonaNegocio();
  const config = leerConfiguracion();

  const app = express();
  aplicarSeguridad(app, config);
  app.use(express.json({ limit: config.limiteCuerpo }));

  app.get('/health', (_req, res) => {
    res.json({ estado: 'ok', fecha: new Date().toISOString() });
  });

  app.get(
    '/health/db',
    asyncHandler(async (_req, res) => {
      await db.query('SELECT 1');
      res.json({ estado: 'ok', baseDeDatos: 'conectada' });
    })
  );

  // Todo /api exige JWT salvo POST /api/auth/login (ver auth.middleware.js).
  app.use('/api', autenticar);
  cargarModulos(app, directorioModulos);

  app.use(noEncontrado);
  app.use(manejadorErrores);
  return app;
};

module.exports = crearApp;
