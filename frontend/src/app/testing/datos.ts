// Datos de prueba compartidos por las pruebas del front.
// Los nombres son los de los integrantes del equipo (README); todo lo demás es FALSO e inventado:
// cédulas sintéticas (patrones con ceros, comprobadas contra validarCedula del back), correos en
// ejemplo.com y teléfonos ficticios. Ningún dato personal real.
import { Cliente } from '../shared/modelos/cliente';
import { Membresia } from '../shared/modelos/membresia';
import { Pago } from '../shared/modelos/pago';
import { Acceso, AccesoDentro } from '../shared/modelos/acceso';
import { ReporteAsistencia, ReporteMorosos, ReportePorVencer } from '../shared/modelos/reporte';

export const API = 'http://localhost:3000/api';
export const TOKEN_FALSO = 'cabecera.carga.firma-falsa';
export const EMAIL_ADMIN = 'admin@ejemplo.com';
export const CLAVE_DE_PRUEBA = 'clave-de-prueba-1';

// Válidas según el algoritmo del back (provincia, tercer dígito y módulo 10), pero inventadas.
export const CEDULA_VALIDA = '0100000009';
export const CEDULA_VALIDA_2 = '0200000008';
export const CEDULA_PROVINCIA_30 = '3000000004';
// Tercer dígito 5: al duplicarlo da 10 y el algoritmo resta 9 (rama del módulo 10).
export const CEDULA_DIGITO_DUPLICADO_MAYOR_9 = '0150000008';
// Inválidas, cada una por una sola regla (mismos mensajes que el back).
export const CEDULA_VERIFICADOR_MALO = '0100000008';
export const CEDULA_CORTA = '010000000';
export const CEDULA_LARGA = '01000000091';
export const CEDULA_CON_LETRAS = '01000000AB';
export const CEDULA_PROVINCIA_25 = '2500000009';
export const CEDULA_PROVINCIA_00 = '0000000000';
export const CEDULA_TERCER_DIGITO_6 = '0160000004';

export const TELEFONO_FICTICIO = '0990000001';

export const CLIENTE_MAYCOL: Cliente = {
  id_cliente: 1,
  nombre: 'Maycol Celi',
  cedula: CEDULA_VALIDA,
  telefono: TELEFONO_FICTICIO,
  email: 'maycol.celi@ejemplo.com',
};

// Lleva tilde en el nombre: sirve para las búsquedas sin tildes ni mayúsculas.
export const CLIENTE_RUBEN: Cliente = {
  id_cliente: 2,
  nombre: 'Rubén Bustos',
  cedula: CEDULA_VALIDA_2,
  telefono: null,
  email: 'ruben.bustos@ejemplo.com',
};

export const MEMBRESIA_MENSUAL: Membresia = {
  id_membresia: 1,
  nombre: 'mensual',
  precio: 30,
  duracion_dias: 30,
};

export const MEMBRESIA_ANUAL: Membresia = {
  id_membresia: 2,
  nombre: 'anual',
  precio: 300,
  duracion_dias: 365,
};

export const CLIENTE_ANDRES: Cliente = {
  id_cliente: 3,
  nombre: 'Andres Espinosa',
  cedula: CEDULA_PROVINCIA_30,
  telefono: '0990000003',
  email: 'andres.espinosa@ejemplo.com',
};

export const CLIENTE_DANNY: Cliente = {
  id_cliente: 4,
  nombre: 'Danny Tiupul',
  cedula: CEDULA_DIGITO_DUPLICADO_MAYOR_9,
  telefono: null,
  email: 'danny.tiupul@ejemplo.com',
};

// Fecha fija de las pruebas de pagos, accesos y reportes (se usa con vi.setSystemTime).
export const HOY = '2026-12-12';

// Maycol: pago vigente (CP-PAG-01: 2026-12-12 + 30 días = 2027-01-11).
export const PAGO_MAYCOL: Pago = {
  id_pago: 1,
  id_cliente: 1,
  id_membresia: 1,
  fecha_pago: '2026-12-12',
  fecha_vencimiento: '2027-01-11',
  monto: 30,
  estado: 'PAGADO',
};

// Rubén: pago pendiente (no da vigencia).
export const PAGO_RUBEN_PENDIENTE: Pago = {
  id_pago: 2,
  id_cliente: 2,
  id_membresia: 1,
  fecha_pago: '2026-12-10',
  fecha_vencimiento: '2027-01-09',
  monto: 30,
  estado: 'PENDIENTE',
};

// Andres: pagado pero ya vencido (hace 60 días con la membresía de 30).
export const PAGO_ANDRES_VENCIDO: Pago = {
  id_pago: 3,
  id_cliente: 3,
  id_membresia: 1,
  fecha_pago: '2026-10-13',
  fecha_vencimiento: '2026-11-12',
  monto: 30,
  estado: 'PAGADO',
};

// Danny: pago anulado.
export const PAGO_DANNY_ANULADO: Pago = {
  id_pago: 4,
  id_cliente: 4,
  id_membresia: 2,
  fecha_pago: '2026-12-01',
  fecha_vencimiento: '2027-12-01',
  monto: 300,
  estado: 'ANULADO',
};

// Accesos en UTC, como los devuelve el back.
export const ACCESO_ABIERTO_MAYCOL: Acceso = {
  id_acceso: 10,
  id_cliente: 1,
  fecha_hora_entrada: '2026-12-12T13:00:00.000Z',
  fecha_hora_salida: null,
};

export const ACCESO_CERRADO_RUBEN: Acceso = {
  id_acceso: 11,
  id_cliente: 2,
  fecha_hora_entrada: '2026-12-11T13:00:00.000Z',
  fecha_hora_salida: '2026-12-11T14:35:00.000Z',
  permanencia_minutos: 95,
};

export const DENTRO_MAYCOL: AccesoDentro = {
  ...ACCESO_ABIERTO_MAYCOL,
  nombre: CLIENTE_MAYCOL.nombre,
  cedula: CLIENTE_MAYCOL.cedula,
};

// Reportes con la forma exacta que devuelve el back.
export const REPORTE_POR_VENCER: ReportePorVencer = {
  fecha: HOY,
  dias: 7,
  total: 2,
  clientes: [
    { id_cliente: 2, nombre: 'Rubén Bustos', email: CLIENTE_RUBEN.email, fecha_vencimiento: HOY, dias_restantes: 0 },
    { id_cliente: 1, nombre: 'Maycol Celi', email: CLIENTE_MAYCOL.email, fecha_vencimiento: '2026-12-13', dias_restantes: 1 },
  ],
};

export const REPORTE_MOROSOS: ReporteMorosos = {
  fecha: HOY,
  total: 2,
  clientes: [
    {
      id_cliente: 3,
      nombre: 'Andres Espinosa',
      email: CLIENTE_ANDRES.email,
      motivo: 'MEMBRESIA_VENCIDA',
      ultimo_vencimiento: '2026-11-12',
    },
    {
      id_cliente: 4,
      nombre: 'Danny Tiupul',
      email: CLIENTE_DANNY.email,
      motivo: 'PAGO_PENDIENTE',
      ultimo_vencimiento: null,
    },
  ],
};

export const REPORTE_ASISTENCIA: ReporteAsistencia = {
  desde: '2026-11-13',
  hasta: HOY,
  total_visitas: 5,
  clientes: [
    { id_cliente: 1, nombre: 'Maycol Celi', visitas: 3, minutos_totales: 185, accesos_abiertos: 1 },
    { id_cliente: 2, nombre: 'Rubén Bustos', visitas: 2, minutos_totales: 95, accesos_abiertos: 0 },
  ],
};
