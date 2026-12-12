// Configuración de seguridad leída del entorno (parcial 2).
const { leerConfiguracion } = require('../../src/config/seguridad');

describe('config/seguridad: leerConfiguracion', () => {
  test('sin variables usa valores por defecto seguros', () => {
    // Act
    const config = leerConfiguracion({});
    // Assert
    expect(config).toEqual({
      corsOrigenes: ['http://localhost:4200'],
      limiteCuerpo: '10kb',
      rateLimit: {
        activo: true,
        general: { ventanaMs: 60000, maximo: 300 },
        login: { ventanaMs: 60000, maximo: 10 },
      },
    });
  });

  test('lee los valores del entorno', () => {
    const config = leerConfiguracion({
      CORS_ORIGIN: 'http://localhost:4200, https://gimnasio.example.com ',
      BODY_LIMIT: '20kb',
      RATE_LIMIT_WINDOW_MS: '1000',
      RATE_LIMIT_MAX: '50',
      RATE_LIMIT_LOGIN_WINDOW_MS: '2000',
      RATE_LIMIT_LOGIN_MAX: '3',
    });
    expect(config.corsOrigenes).toEqual(['http://localhost:4200', 'https://gimnasio.example.com']);
    expect(config.limiteCuerpo).toBe('20kb');
    expect(config.rateLimit.general).toEqual({ ventanaMs: 1000, maximo: 50 });
    expect(config.rateLimit.login).toEqual({ ventanaMs: 2000, maximo: 3 });
  });

  test('RATE_LIMIT_ENABLED=false desactiva el límite (para JMeter)', () => {
    expect(leerConfiguracion({ RATE_LIMIT_ENABLED: 'false' }).rateLimit.activo).toBe(false);
    expect(leerConfiguracion({ RATE_LIMIT_ENABLED: 'true' }).rateLimit.activo).toBe(true);
  });

  test('rechaza CORS_ORIGIN="*" (CORS abierto)', () => {
    expect(() => leerConfiguracion({ CORS_ORIGIN: '*' })).toThrow('CORS_ORIGIN no puede ser "*"');
  });

  test.each([
    ['RATE_LIMIT_ENABLED', 'tal-vez'],
    ['RATE_LIMIT_MAX', '0'],
    ['RATE_LIMIT_MAX', 'abc'],
    ['RATE_LIMIT_LOGIN_MAX', '-1'],
    ['RATE_LIMIT_WINDOW_MS', '1.5'],
  ])('rechaza %s=%p con un error claro', (variable, valor) => {
    expect(() => leerConfiguracion({ [variable]: valor })).toThrow(variable);
  });
});
