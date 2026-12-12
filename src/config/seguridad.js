// Configuración de seguridad leída del entorno (parcial 2). Todos los valores son opcionales.
const POR_DEFECTO = {
  CORS_ORIGIN: 'http://localhost:4200',
  BODY_LIMIT: '10kb',
  RATE_LIMIT_WINDOW_MS: 60000,
  RATE_LIMIT_MAX: 300,
  RATE_LIMIT_LOGIN_WINDOW_MS: 60000,
  RATE_LIMIT_LOGIN_MAX: 10,
};

const enteroPositivo = (env, variable) => {
  const valor = env[variable];
  if (valor === undefined || valor === '') {
    return POR_DEFECTO[variable];
  }
  if (!/^\d+$/.test(valor) || Number(valor) <= 0) {
    throw new Error(`${variable} debe ser un entero positivo`);
  }
  return Number(valor);
};

const booleano = (env, variable) => {
  const valor = env[variable];
  if (valor === undefined || valor === '') {
    return true;
  }
  if (valor !== 'true' && valor !== 'false') {
    throw new Error(`${variable} debe ser "true" o "false"`);
  }
  return valor === 'true';
};

const origenes = (env) => {
  const lista = (env.CORS_ORIGIN || POR_DEFECTO.CORS_ORIGIN)
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);
  if (lista.includes('*')) {
    throw new Error('CORS_ORIGIN no puede ser "*": indica el origen exacto del front');
  }
  return lista;
};

const leerConfiguracion = (env = process.env) => ({
  corsOrigenes: origenes(env),
  limiteCuerpo: env.BODY_LIMIT || POR_DEFECTO.BODY_LIMIT,
  rateLimit: {
    activo: booleano(env, 'RATE_LIMIT_ENABLED'),
    general: {
      ventanaMs: enteroPositivo(env, 'RATE_LIMIT_WINDOW_MS'),
      maximo: enteroPositivo(env, 'RATE_LIMIT_MAX'),
    },
    login: {
      ventanaMs: enteroPositivo(env, 'RATE_LIMIT_LOGIN_WINDOW_MS'),
      maximo: enteroPositivo(env, 'RATE_LIMIT_LOGIN_MAX'),
    },
  },
});

module.exports = { leerConfiguracion };
