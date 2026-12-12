// Fase 7: una sola regla de "fecha de negocio" (día calendario en la zona APP_TZ, por defecto
// America/Guayaquil), sin depender de la zona del proceso. Se verifica con relojes simulados en
// los límites 18:59, 19:00 y 23:59 hora de Ecuador (UTC-5) y se corre con TZ=UTC y
// TZ=America/Guayaquil (ver docs/guia-replica.md, fase 7).
const { fechaNegocio, zonaNegocio, hoy } = require('../../src/shared/fechas');
const { hoy: hoyPagos } = require('../../src/modules/pago/pago.vigencia');
const { fijarReloj } = require('../helpers/reloj');

// Instantes en UTC y su hora en Ecuador
const ECU_18_59 = '2026-12-11T23:59:00.000Z'; // 11 dic, 18:59
const ECU_19_00 = '2026-12-12T00:00:00.000Z'; // 11 dic, 19:00 (en UTC ya es 12 dic)
const ECU_23_59 = '2026-12-12T04:59:00.000Z'; // 11 dic, 23:59
const ECU_00_00 = '2026-12-12T05:00:00.000Z'; // 12 dic, 00:00


describe('fecha de negocio (APP_TZ)', () => {
  const zonaOriginal = process.env.APP_TZ;

  afterEach(() => {
    if (zonaOriginal === undefined) {
      delete process.env.APP_TZ;
    } else {
      process.env.APP_TZ = zonaOriginal;
    }
    jest.useRealTimers();
  });

  describe('zonaNegocio', () => {
    test('por defecto es America/Guayaquil', () => {
      delete process.env.APP_TZ;
      expect(zonaNegocio()).toBe('America/Guayaquil');
    });

    test('vacía también usa America/Guayaquil', () => {
      process.env.APP_TZ = '';
      expect(zonaNegocio()).toBe('America/Guayaquil');
    });

    test('se puede configurar con APP_TZ', () => {
      process.env.APP_TZ = 'UTC';
      expect(zonaNegocio()).toBe('UTC');
    });

    test('rechaza una zona que no es IANA', () => {
      process.env.APP_TZ = 'Marte/Olympus';
      expect(() => zonaNegocio()).toThrow('APP_TZ');
    });
  });

  describe('fechaNegocio en los límites de Ecuador', () => {
    beforeEach(() => {
      delete process.env.APP_TZ;
    });

    test.each([
      ['18:59', ECU_18_59, '2026-12-11'],
      ['19:00', ECU_19_00, '2026-12-11'],
      ['23:59', ECU_23_59, '2026-12-11'],
      ['00:00 del día siguiente', ECU_00_00, '2026-12-12'],
    ])('a las %s hora local devuelve el día local', (_hora, instante, esperado) => {
      expect(fechaNegocio(new Date(instante))).toBe(esperado);
    });

    test('sin argumento usa el reloj actual', () => {
      fijarReloj(ECU_19_00);
      expect(fechaNegocio()).toBe('2026-12-11');
    });

    test('acepta un texto ISO 8601', () => {
      expect(fechaNegocio(ECU_19_00)).toBe('2026-12-11');
    });

    test('con APP_TZ=UTC el mismo instante es otro día', () => {
      process.env.APP_TZ = 'UTC';
      expect(fechaNegocio(new Date(ECU_19_00))).toBe('2026-12-12');
    });

    test('rechaza un instante inválido', () => {
      expect(() => fechaNegocio(new Date('no es fecha'))).toThrow(RangeError);
    });
  });

  describe('hoy() con reloj simulado (no depende de la zona del proceso)', () => {
    beforeEach(() => {
      delete process.env.APP_TZ;
    });

    test.each([
      ['18:59', ECU_18_59, '2026-12-11'],
      ['19:00', ECU_19_00, '2026-12-11'],
      ['23:59', ECU_23_59, '2026-12-11'],
    ])('shared/fechas.hoy a las %s', (_hora, instante, esperado) => {
      fijarReloj(instante);
      expect(hoy()).toBe(esperado);
    });

    test.each([
      ['18:59', ECU_18_59, '2026-12-11'],
      ['19:00', ECU_19_00, '2026-12-11'],
      ['23:59', ECU_23_59, '2026-12-11'],
    ])('pago.vigencia.hoy usa la misma regla a las %s', (_hora, instante, esperado) => {
      fijarReloj(instante);
      expect(hoyPagos()).toBe(esperado);
    });
  });
});
