const { ErrorValidacion } = require('../../shared/errores');

const validarMembresia = (datos) => {
  const { nombre, precio, duracion_dias } = datos;

  if (typeof nombre !== 'string' || nombre.trim().length < 1 || nombre.trim().length > 30) {
    throw new ErrorValidacion('El nombre es obligatorio y debe tener entre 1 y 30 caracteres');
  }
  
  // Corrección parcial 1: antes `precio < 0` aceptaba 0, ahora `precio <= 0` lo rechaza.
  if (typeof precio !== 'number' || precio <= 0 || precio >= 1000000) {
    throw new ErrorValidacion('El precio debe ser mayor a 0 y menor a 1,000,000');
  }
  
  if (!Number.isInteger(duracion_dias) || duracion_dias <= 0) {
    throw new ErrorValidacion('La duración en días debe ser un número entero mayor a 0');
  }

  // Corrección parcial 1: antes solo hacía trim, ahora también pasa el nombre a minúsculas.
  return { nombre: nombre.trim().toLowerCase(), precio, duracion_dias };
};

module.exports = { validarMembresia };