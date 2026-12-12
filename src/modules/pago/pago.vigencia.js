// Las fechas son texto 'YYYY-MM-DD', por lo que comparar como texto equivale a comparar fechas.
// Fase 7: "hoy" es la fecha de negocio compartida (zona APP_TZ); antes era una copia que usaba la
// hora local del proceso.
const { hoy } = require('../../shared/fechas');

// Un pago da vigencia si fue PAGADO y la fecha cae entre el pago y el vencimiento.
// Corrección parcial 1: antes usaba `fecha < fecha_vencimiento` y no miraba el estado;
// ahora el día del vencimiento es vigente (`<=`) y solo cuentan los pagos PAGADO.
const esVigente = (pago, fecha) =>
  pago.estado === 'PAGADO' &&
  pago.fecha_pago <= fecha &&
  fecha <= pago.fecha_vencimiento;

// Mayor vencimiento entre los pagos vigentes en la fecha, o null si no hay ninguno.
const vencimientoVigente = (pagos, fecha) => {
  const vigentes = pagos.filter((pago) => esVigente(pago, fecha));
  if (vigentes.length === 0) {
    return null;
  }
  return vigentes.map((pago) => pago.fecha_vencimiento).sort().pop();
};

module.exports = { hoy, esVigente, vencimientoVigente };
