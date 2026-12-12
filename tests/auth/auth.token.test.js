// CP-AUTH-01, 06 y 07: emisión y verificación del JWT.
const jwt = require('jsonwebtoken');
const { crearToken, verificarToken, validarConfiguracionToken } = require('../../src/modules/auth/auth.token');
const { ErrorNoAutenticado } = require('../../src/shared/errores');

const USUARIO = { id_usuario: 7, email: 'admin@gimnasio.local', rol: 'admin' };

describe('auth.token', () => {
  const original = { secreto: process.env.JWT_SECRET, expira: process.env.JWT_EXPIRES_IN };

  afterEach(() => {
    process.env.JWT_SECRET = original.secreto;
    process.env.JWT_EXPIRES_IN = original.expira;
  });

  test('crea un token de 1 hora con sub, email y rol', () => {
    // Act
    const { token, expiresIn } = crearToken(USUARIO);
    // Assert
    const datos = jwt.decode(token, { complete: true });
    expect(expiresIn).toBe(3600);
    expect(datos.header.alg).toBe('HS256');
    expect(datos.payload).toMatchObject({ sub: '7', email: 'admin@gimnasio.local', rol: 'admin' });
    expect(datos.payload.exp - datos.payload.iat).toBe(3600);
  });

  test('respeta JWT_EXPIRES_IN', () => {
    process.env.JWT_EXPIRES_IN = '15m';
    expect(crearToken(USUARIO).expiresIn).toBe(900);
  });

  test('sin JWT_EXPIRES_IN usa 1 hora', () => {
    delete process.env.JWT_EXPIRES_IN;
    expect(crearToken(USUARIO).expiresIn).toBe(3600);
  });

  test('verifica un token válido y devuelve sus datos', () => {
    const { token } = crearToken(USUARIO);
    expect(verificarToken(token)).toMatchObject({ sub: '7', rol: 'admin' });
  });

  test('rechaza un token manipulado (CP-AUTH-06)', () => {
    const { token } = crearToken(USUARIO);
    const [cabecera, , firma] = token.split('.');
    const cuerpoFalso = Buffer.from(JSON.stringify({ sub: '1', rol: 'admin' })).toString('base64url');
    expect(() => verificarToken(`${cabecera}.${cuerpoFalso}.${firma}`)).toThrow(ErrorNoAutenticado);
  });

  test('rechaza un token firmado con otro secreto', () => {
    const token = jwt.sign({ sub: '7' }, 'otro-secreto-de-al-menos-treinta-y-dos-caracteres');
    expect(() => verificarToken(token)).toThrow(ErrorNoAutenticado);
  });

  test('rechaza un token sin firma (alg none)', () => {
    const token = jwt.sign({ sub: '7' }, null, { algorithm: 'none' });
    expect(() => verificarToken(token)).toThrow(ErrorNoAutenticado);
  });

  test('rechaza un token expirado (CP-AUTH-07)', () => {
    const vencido = jwt.sign({ sub: '7', exp: Math.floor(Date.now() / 1000) - 10 }, process.env.JWT_SECRET);
    expect(() => verificarToken(vencido)).toThrow('Token inválido o expirado');
  });

  test('rechaza un texto que no es JWT', () => {
    expect(() => verificarToken('no-es-un-token')).toThrow(ErrorNoAutenticado);
  });

  test('sin JWT_SECRET lanza un error de configuración claro', () => {
    delete process.env.JWT_SECRET;
    expect(() => validarConfiguracionToken()).toThrow('Falta la variable de entorno JWT_SECRET');
    expect(() => crearToken(USUARIO)).toThrow('JWT_SECRET');
  });

  test('un JWT_SECRET de menos de 32 caracteres se rechaza', () => {
    process.env.JWT_SECRET = 'corto';
    expect(() => validarConfiguracionToken()).toThrow('al menos 32 caracteres');
  });
});
