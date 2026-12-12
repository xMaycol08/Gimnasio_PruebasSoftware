// Utilidades de fechas. Las fechas (DATE) son texto 'YYYY-MM-DD'.
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MS_POR_DIA = 86400000;
const ZONA_POR_DEFECTO = 'America/Guayaquil';

const aUtc = (fecha) => new Date(`${fecha}T00:00:00Z`);

// Fase 7: una sola regla de "fecha de negocio". Un instante pertenece al día calendario que marca
// el reloj del gimnasio, en la zona APP_TZ (por defecto America/Guayaquil), sin importar la zona
// del proceso de Node ni la de PostgreSQL. Antes la entrada usaba el día UTC (toISOString) y los
// reportes el día local del servidor: en Ecuador, desde las 19:00, daban días distintos.
const formatos = new Map();

const formatoDeZona = (zona) => {
  if (!formatos.has(zona)) {
    try {
      formatos.set(
        zona,
        new Intl.DateTimeFormat('en-CA', {
          timeZone: zona,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        })
      );
    } catch {
      throw new Error(`APP_TZ debe ser una zona horaria IANA válida (recibido: "${zona}")`);
    }
  }
  return formatos.get(zona);
};

const zonaNegocio = () => {
  const zona = process.env.APP_TZ || ZONA_POR_DEFECTO;
  formatoDeZona(zona);
  return zona;
};

// Fecha de negocio 'YYYY-MM-DD' de un instante (Date o texto ISO 8601).
const fechaNegocio = (instante = new Date()) => {
  const fecha = instante instanceof Date ? instante : new Date(instante);
  // 'en-CA' formatea como YYYY-MM-DD; lanza RangeError si el instante no es válido.
  return formatoDeZona(zonaNegocio()).format(fecha);
};

// Fecha de hoy en la zona del negocio como 'YYYY-MM-DD'.
const hoy = () => fechaNegocio(new Date());

const esFechaValida = (valor) => {
  if (typeof valor !== 'string' || !FORMATO_FECHA.test(valor)) {
    return false;
  }
  const fecha = aUtc(valor);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
};

const sumarDias = (fecha, dias) => {
  const resultado = aUtc(fecha);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
};

// Días entre dos fechas (positivo si "hasta" es posterior a "desde").
const diasEntre = (desde, hasta) => Math.round((aUtc(hasta) - aUtc(desde)) / MS_POR_DIA);

module.exports = { hoy, fechaNegocio, zonaNegocio, esFechaValida, sumarDias, diasEntre };
