// Fase 7: pg-mem detecta la violación de una FK al borrar, pero lanza el error sin el código de
// PostgreSQL (code === undefined). PostgreSQL real responde 23503 (lo comprueba el E2E contra
// Docker, 04-flujo-catalogo.spec.ts). Este adaptador le pone el código real para que las pruebas
// de integración ejerzan la misma traducción a 409 que en producción. Solo se usa en pruebas.
const { crearBaseEnMemoria } = require('./baseEnMemoria');

const VIOLACION_FK = /violates foreign key constraint/;

const crearBaseConCodigos = () => {
  const base = crearBaseEnMemoria();
  return {
    query: async (texto, parametros) => {
      try {
        return await base.query(texto, parametros);
      } catch (error) {
        if (error.code === undefined && VIOLACION_FK.test(error.message)) {
          error.code = '23503';
        }
        throw error;
      }
    },
  };
};

module.exports = { crearBaseConCodigos };
