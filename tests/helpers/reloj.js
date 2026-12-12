// Reloj simulado para las pruebas de zona horaria (fase 7): solo se simula Date, así supertest,
// pg-mem y las promesas siguen usando los temporizadores reales.
const NO_SIMULAR = [
  'nextTick', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval',
  'setTimeout', 'clearTimeout', 'queueMicrotask', 'hrtime', 'performance',
];

const fijarReloj = (instante) => {
  jest.useFakeTimers({ now: new Date(instante), doNotFake: NO_SIMULAR });
};

// Instantes en UTC y su hora en Ecuador (UTC-5, sin horario de verano).
const ECUADOR = {
  '11dic_18_59': '2026-12-11T23:59:00.000Z',
  '11dic_19_00': '2026-12-12T00:00:00.000Z',
  '11dic_23_59': '2026-12-12T04:59:00.000Z',
  '12dic_00_00': '2026-12-12T05:00:00.000Z',
};

module.exports = { fijarReloj, ECUADOR };
