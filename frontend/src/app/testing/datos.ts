// Datos de prueba compartidos por las pruebas del front.
// Los nombres son los de los integrantes del equipo (README); todo lo demás es FALSO e inventado:
// cédulas sintéticas (patrones con ceros, comprobadas contra validarCedula del back), correos en
// ejemplo.com y teléfonos ficticios. Ningún dato personal real.
import { Cliente } from '../shared/modelos/cliente';
import { Membresia } from '../shared/modelos/membresia';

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
