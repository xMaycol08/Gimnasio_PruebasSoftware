// Corrección parcial 1: antes una lista `fueraDeCobertura` sacaba de la ejecución normal las pruebas
// de integración, acceso a datos e infraestructura y el umbral era 70 %; ahora corren todas y el
// umbral global es 90 % en las cuatro métricas.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests', '<rootDir>/src'],
  testMatch: ['**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/'],
  // Parcial 2: JWT_SECRET aleatorio y rate limit desactivado para todas las pruebas.
  setupFiles: ['<rootDir>/tests/setup/entorno.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: {
      statements: 90,
      branches: 90,
      functions: 90,
      lines: 90,
    },
  },
};
