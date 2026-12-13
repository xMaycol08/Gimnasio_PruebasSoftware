const {
  ErrorNoEncontrado,
  ErrorConflicto,
  ErrorReglaNegocio,
} = require('../../shared/errores');
const {
  validarIdCliente,
  validarFechaHora,
  validarOrdenFechas,
  extraerFechaYMD,
} = require('./acceso.validaciones');
const { calcularPermanenciaMinutos } = require('./acceso.permanencia');

const MENSAJE_ENTRADA_ABIERTA = 'El cliente ya tiene una entrada abierta';
// Código de PostgreSQL para una violación de restricción UNIQUE.
const VIOLACION_UNICA = '23505';

const crearServicio = ({
  repositorio = require('./acceso.repositorio'),
  obtenerClientes = () => require('../cliente'),
  obtenerPagos = () => require('../pago'),
} = {}) => ({
  async registrarEntrada(idClienteRaw, fechaHoraRaw) {
    const idCliente = validarIdCliente(idClienteRaw);
    const fechaHora = validarFechaHora(fechaHoraRaw);

    const clientes = obtenerClientes();
    const existe = await clientes.clienteExiste(idCliente);
    if (!existe) {
      throw new ErrorNoEncontrado(`El cliente con id ${idCliente} no existe`);
    }

    const fechaYMD = extraerFechaYMD(fechaHora);
    const pagos = obtenerPagos();
    const tieneVigente = await pagos.tieneMembresiaVigente(idCliente, fechaYMD);
    if (!tieneVigente) {
      throw new ErrorReglaNegocio('Membresía vencida o inexistente');
    }

    // Corrección parcial 1: antes no se revisaba si había una entrada abierta (doble entrada),
    // ahora se consulta buscarAbiertoPorCliente y se responde 409.
    const accesoAbierto = await repositorio.buscarAbiertoPorCliente(idCliente);
    if (accesoAbierto) {
      throw new ErrorConflicto(MENSAJE_ENTRADA_ABIERTA);
    }

    try {
      return await repositorio.crearEntrada({
        id_cliente: idCliente,
        fecha_hora_entrada: fechaHora,
      });
    } catch (error) {
      // Fase 6 (CP-ACC-13, JMeter): dos entradas simultáneas pueden pasar la verificación de
      // arriba a la vez; el índice único parcial ux_acceso_un_abierto_por_cliente rechaza la
      // segunda (23505). Antes llegaba al manejador como 500; es el mismo conflicto: 409.
      if (error.code === VIOLACION_UNICA) {
        throw new ErrorConflicto(MENSAJE_ENTRADA_ABIERTA);
      }
      throw error;
    }
  },

  async registrarSalida(idClienteRaw, fechaHoraRaw) {
    const idCliente = validarIdCliente(idClienteRaw);
    const fechaHoraSalida = validarFechaHora(fechaHoraRaw);

    const clientes = obtenerClientes();
    const existe = await clientes.clienteExiste(idCliente);
    if (!existe) {
      throw new ErrorNoEncontrado(`El cliente con id ${idCliente} no existe`);
    }

    const accesoAbierto = await repositorio.buscarAbiertoPorCliente(idCliente);
    if (!accesoAbierto) {
      throw new ErrorConflicto('El cliente no tiene una entrada abierta');
    }

    validarOrdenFechas(accesoAbierto.fecha_hora_entrada, fechaHoraSalida);

    const permanencia_minutos = calcularPermanenciaMinutos(
      accesoAbierto.fecha_hora_entrada,
      fechaHoraSalida
    );

    const accesoCerrado = await repositorio.cerrarSalida(
      accesoAbierto.id_acceso,
      fechaHoraSalida
    );

    return {
      ...accesoCerrado,
      permanencia_minutos,
    };
  },

  async listar({ idCliente: idClienteRaw } = {}) {
    let idCliente;
    if (idClienteRaw !== undefined && idClienteRaw !== null && idClienteRaw !== '') {
      idCliente = validarIdCliente(idClienteRaw);
    }
    const accesos = await repositorio.listar(idCliente ? { id_cliente: idCliente } : {});
    return accesos.map((acc) => {
      if (acc.fecha_hora_salida) {
        return {
          ...acc,
          permanencia_minutos: calcularPermanenciaMinutos(
            acc.fecha_hora_entrada,
            acc.fecha_hora_salida
          ),
        };
      }
      return acc;
    });
  },

  async obtenerDentro() {
    return repositorio.listarDentro();
  },
});

module.exports = crearServicio;
