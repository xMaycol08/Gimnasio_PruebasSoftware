// Genera pruebas/jmeter/datos/clientes.csv para JMeter (fase 6).
//   node pruebas/jmeter/scripts/generar-datos.js                 → 40000 filas
//   node pruebas/jmeter/scripts/generar-datos.js --cantidad 5000
//
// Cada fila es un cliente de prueba: nombre de un integrante del equipo y una cédula ecuatoriana
// VÁLIDA y ÚNICA (provincia 01-24, tercer dígito < 6 y dígito verificador módulo 10, las mismas
// reglas de src/modules/cliente/cliente.validaciones.js). El correo (jm.<cédula>@ejemplo.com) y el
// teléfono se arman en el .jmx, así el CSV queda pequeño. Ningún dato corresponde a una persona real.
// La salida es determinista: la misma cantidad produce siempre el mismo archivo.
const fs = require('node:fs');
const path = require('node:path');

const NOMBRES_EQUIPO = ['Maycol Celi', 'Rubén Bustos', 'Andres Espinosa', 'Danny Tiupul'];
const CANTIDAD_POR_DEFECTO = 40000;
const DESTINO = path.join(__dirname, '..', 'datos', 'clientes.csv');

// Dígito verificador de la cédula (módulo 10 con coeficientes 2,1,2,1,...).
const digitoVerificador = (nueveDigitos) => {
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let valor = Number(nueveDigitos[i]);
    if (i % 2 === 0) {
      valor *= 2;
      if (valor > 9) {
        valor -= 9;
      }
    }
    suma += valor;
  }
  return (10 - (suma % 10)) % 10;
};

// n-ésima cédula: provincia (01-24), tercer dígito (0-5) y un correlativo de 6 dígitos.
const cedulaNumero = (n) => {
  const correlativo = n % 1000000;
  const bloque = Math.floor(n / 1000000);
  const provincia = (bloque % 24) + 1;
  const tercero = Math.floor(bloque / 24) % 6;
  const nueve = `${String(provincia).padStart(2, '0')}${tercero}${String(correlativo).padStart(6, '0')}`;
  return `${nueve}${digitoVerificador(nueve)}`;
};

const leerCantidad = (argv) => {
  const indice = argv.indexOf('--cantidad');
  if (indice === -1) {
    return CANTIDAD_POR_DEFECTO;
  }
  const valor = Number(argv[indice + 1]);
  if (!Number.isInteger(valor) || valor <= 0 || valor > 1000000) {
    throw new Error('--cantidad debe ser un entero entre 1 y 1000000');
  }
  return valor;
};

const generar = (cantidad) => {
  const filas = ['nombre,cedula'];
  // Se empieza en la provincia 17 (Pichincha) para que las cédulas se vean conocidas.
  const inicio = 16 * 1000000 + 100000;
  for (let i = 0; i < cantidad; i++) {
    filas.push(`${NOMBRES_EQUIPO[i % NOMBRES_EQUIPO.length]},${cedulaNumero(inicio + i)}`);
  }
  return `${filas.join('\n')}\n`;
};

if (require.main === module) {
  const cantidad = leerCantidad(process.argv);
  fs.mkdirSync(path.dirname(DESTINO), { recursive: true });
  fs.writeFileSync(DESTINO, generar(cantidad), 'utf8');
  process.stdout.write(`clientes.csv: ${cantidad} filas en ${path.relative(process.cwd(), DESTINO)}\n`);
}

module.exports = { digitoVerificador, cedulaNumero, generar };
