const db = require('../../config/db');

// Candidatos para el rango de fechas de negocio [desde, hasta). Ambos son texto 'YYYY-MM-DD'.
// Fase 7: fecha_hora_entrada se guarda en UTC y el día de negocio es el de APP_TZ, así que la
// consulta amplía un día por cada lado (cubre cualquier zona, de UTC-12 a UTC+14) y el servicio
// filtra con fechaNegocio. Antes comparaba el día UTC: en Ecuador una visita después de las 19:00
// caía en el día siguiente.
const listarAccesos = async (desde, hasta) => {
  const { rows } = await db.query(
    `SELECT a.id_acceso, a.id_cliente, c.nombre, a.fecha_hora_entrada, a.fecha_hora_salida
     FROM acceso a
     JOIN cliente c ON c.id_cliente = a.id_cliente
     WHERE a.fecha_hora_entrada >= $1::timestamp - INTERVAL '1 day'
       AND a.fecha_hora_entrada < $2::timestamp + INTERVAL '1 day'
     ORDER BY a.id_cliente, a.fecha_hora_entrada`,
    [desde, hasta]
  );
  return rows;
};

module.exports = { listarAccesos };
