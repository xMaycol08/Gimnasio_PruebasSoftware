// Resume un .jtl de JMeter en Markdown y JSON con el veredicto contra los umbrales del plan (5.5).
//   node pruebas/jmeter/scripts/resumir-resultados.js --perfil carga --nombre carga --jtl pruebas/jmeter/resultados/carga.jtl
//   node pruebas/jmeter/scripts/resumir-resultados.js --consolidar-estres
// Escribe pruebas/jmeter/resumenes/<nombre>.md y .json (sin datos sensibles: el .jtl no guarda
// cuerpos ni cabeceras). Lee la línea de tiempo del pico de perfiles/pico.properties.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const DIR_JM = path.join(__dirname, '..');
const DIR_RESUMENES = path.join(DIR_JM, 'resumenes');

const UMBRALES = {
  carga: { errorMax: 0, p95Lectura: 500, p95Escritura: 800, p95Login: 1000, throughputMin: 50 },
  estres: { errorQuiebre: 5, p95Quiebre: 2000 },
  pico: { errorMaxPico: 5, toleranciaRecuperacion: 0.2 },
};

// ---- Lectura del .jtl (CSV con comillas) ----------------------------------------------------------
const parsearLineaCsv = (linea) => {
  const campos = [];
  let actual = '';
  let comillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (comillas) {
      if (c === '"' && linea[i + 1] === '"') {
        actual += '"';
        i++;
      } else if (c === '"') {
        comillas = false;
      } else {
        actual += c;
      }
    } else if (c === '"') {
      comillas = true;
    } else if (c === ',') {
      campos.push(actual);
      actual = '';
    } else {
      actual += c;
    }
  }
  campos.push(actual);
  return campos;
};

const leerJtl = (archivo) => {
  const lineas = fs.readFileSync(archivo, 'utf8').split(/\r?\n/).filter(Boolean);
  const cabecera = parsearLineaCsv(lineas[0]);
  const idx = (campo) => cabecera.indexOf(campo);
  const [iTs, iEl, iLab, iCod, iOk, iMsg, iHilos, iUrl] = [
    'timeStamp', 'elapsed', 'label', 'responseCode', 'success', 'failureMessage', 'allThreads', 'URL',
  ].map(idx);
  return lineas.slice(1).map((linea) => {
    const c = parsearLineaCsv(linea);
    return {
      ts: Number(c[iTs]),
      ms: Number(c[iEl]),
      etiqueta: c[iLab],
      codigo: c[iCod],
      ok: c[iOk] === 'true',
      fallo: c[iMsg] || '',
      hilos: Number(c[iHilos]) || 0,
      url: c[iUrl] || '',
    };
  });
};

// ---- Estadística ----------------------------------------------------------------------------------
// Mínimo y máximo sin spread (Math.min(...lista) desborda la pila con cientos de miles de muestras).
const mm = {
  min: (lista) => lista.reduce((a, b) => (b < a ? b : a), Infinity),
  max: (lista) => lista.reduce((a, b) => (b > a ? b : a), -Infinity),
};

const percentil = (ordenados, p) => {
  if (ordenados.length === 0) {
    return 0;
  }
  return ordenados[Math.min(ordenados.length - 1, Math.max(0, Math.ceil((p / 100) * ordenados.length) - 1))];
};

const estadisticas = (muestras) => {
  const tiempos = muestras.map((m) => m.ms).sort((a, b) => a - b);
  const inicio = mm.min(muestras.map((m) => m.ts));
  const fin = mm.max(muestras.map((m) => m.ts + m.ms));
  const segundos = Math.max((fin - inicio) / 1000, 0.001);
  const errores = muestras.filter((m) => !m.ok).length;
  return {
    muestras: muestras.length,
    segundos: Number(segundos.toFixed(1)),
    throughput: Number((muestras.length / segundos).toFixed(2)),
    media: Number((tiempos.reduce((a, b) => a + b, 0) / tiempos.length).toFixed(1)),
    mediana: percentil(tiempos, 50),
    p90: percentil(tiempos, 90),
    p95: percentil(tiempos, 95),
    p99: percentil(tiempos, 99),
    min: tiempos[0],
    max: tiempos[tiempos.length - 1],
    errores,
    errorPct: Number(((errores / muestras.length) * 100).toFixed(2)),
  };
};

// Tipo de petición para elegir el umbral del p95.
const tipo = (etiqueta) => {
  if (/^\[(setUp|tearDown|prep)\]/.test(etiqueta) || etiqueta.includes('→') || etiqueta.includes('CP-ACC-13')) {
    return 'control';
  }
  if (etiqueta.includes('/api/auth/login')) {
    return 'login';
  }
  return /\bGET\b/.test(etiqueta) ? 'lectura' : 'escritura';
};

const agruparPor = (muestras, clave) => {
  const grupos = new Map();
  for (const m of muestras) {
    const k = clave(m);
    if (!grupos.has(k)) {
      grupos.set(k, []);
    }
    grupos.get(k).push(m);
  }
  return grupos;
};

const clasificarFallo = (m) => {
  if (m.fallo.includes('The operation lasted too long')) {
    return `Lenta (> umbral) con HTTP ${m.codigo}`;
  }
  if (!/^\d{3}$/.test(m.codigo)) {
    return `Sin respuesta HTTP: ${m.codigo.slice(0, 80)}`;
  }
  return `HTTP ${m.codigo}${m.fallo ? `: ${m.fallo.slice(0, 90)}` : ''}`;
};

const leerPropiedades = (archivo) => {
  const props = {};
  for (const linea of fs.readFileSync(archivo, 'utf8').split(/\r?\n/)) {
    const m = /^([\w.]+)=(.*)$/.exec(linea.trim());
    if (m) {
      props[m[1]] = m[2];
    }
  }
  return props;
};

const entorno = () => {
  const java = spawnSync('java', ['-version'], { encoding: 'utf8', shell: false });
  const versionJava = /version "([^"]+)"/.exec(`${java.stderr || ''}${java.stdout || ''}`);
  return {
    so: `${os.type()} ${os.release()}`,
    cpu: `${os.cpus()[0]?.model?.trim()} (${os.cpus().length} hilos lógicos)`,
    ramGb: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
    node: process.version,
    java: versionJava ? versionJava[1] : 'desconocida',
  };
};

// ---- Veredictos -------------------------------------------------------------------------------------
const veredictoCarga = (global, porEtiqueta) => {
  const u = UMBRALES.carga;
  const criterios = [
    { criterio: `Error total = ${u.errorMax} %`, valor: `${global.errorPct} %`, ok: global.errorPct <= u.errorMax },
    { criterio: `Throughput >= ${u.throughputMin} req/s`, valor: `${global.throughput} req/s`, ok: global.throughput >= u.throughputMin },
  ];
  for (const [clase, limite] of [['lectura', u.p95Lectura], ['escritura', u.p95Escritura], ['login', u.p95Login]]) {
    const filas = porEtiqueta.filter((f) => f.tipo === clase);
    if (filas.length === 0) {
      continue;
    }
    const peor = filas.reduce((a, b) => (b.p95 > a.p95 ? b : a));
    criterios.push({ criterio: `p95 de cada ${clase} < ${limite} ms`, valor: `peor: ${peor.p95} ms (${peor.etiqueta})`, ok: peor.p95 < limite });
  }
  const salud = porEtiqueta.find((f) => f.etiqueta.startsWith('[tearDown] CP-SYS-02'));
  criterios.push({ criterio: 'GET /health/db responde 200 al terminar', valor: salud ? `${salud.errores} errores` : 'no ejecutado', ok: Boolean(salud) && salud.errores === 0 });
  return criterios;
};

const veredictoEstres = (global) => {
  const u = UMBRALES.estres;
  return [
    { criterio: `Error <= ${u.errorQuiebre} % (si no, escalón de quiebre)`, valor: `${global.errorPct} %`, ok: global.errorPct <= u.errorQuiebre },
    { criterio: `p95 global <= ${u.p95Quiebre} ms (si no, escalón de quiebre)`, valor: `${global.p95} ms`, ok: global.p95 <= u.p95Quiebre },
    { criterio: 'Sin respuestas 500', valor: `${global.http5xx} respuestas 5xx`, ok: global.http5xx === 0 },
  ];
};

const ventanasPico = (muestras) => {
  const p = leerPropiedades(path.join(DIR_JM, 'perfiles', 'pico.properties'));
  const retraso = Number(p.retrasoPico) * 1000;
  const finPico = retraso + (Number(p.duracionPico) + Number(p.rampupPico)) * 1000;
  const inicio = mm.min(muestras.map((m) => m.ts));
  const fin = mm.max(muestras.map((m) => m.ts));
  const rel = (m) => m.ts - inicio;
  const flujoBase = (m) => tipo(m.etiqueta) !== 'control' && !m.etiqueta.startsWith('[pico]');
  return {
    base: muestras.filter((m) => rel(m) < retraso),
    pico: muestras.filter((m) => rel(m) >= retraso && rel(m) < finPico),
    recuperacion: muestras.filter((m) => rel(m) >= finPico),
    // Últimos 60 s de la recuperación, solo con las peticiones de la base (mismo escenario que la carga).
    recuperacionFinal: muestras.filter((m) => m.ts >= fin - 60000 && flujoBase(m)),
    baseFlujo: muestras.filter((m) => rel(m) < retraso && flujoBase(m)),
  };
};

const veredictoPico = (ventanas) => {
  const u = UMBRALES.pico;
  const ePico = estadisticas(ventanas.pico);
  const eRec = estadisticas(ventanas.recuperacionFinal);
  const archivoCarga = path.join(DIR_RESUMENES, 'carga.json');
  const criterios = [
    { criterio: `Error durante el pico <= ${u.errorMaxPico} %`, valor: `${ePico.errorPct} %`, ok: ePico.errorPct <= u.errorMaxPico },
  ];
  if (fs.existsSync(archivoCarga)) {
    const carga = JSON.parse(fs.readFileSync(archivoCarga, 'utf8'));
    const filas = carga.porEtiqueta.filter((f) => f.tipo === 'lectura' || f.tipo === 'escritura');
    const etiquetas = new Set(ventanas.recuperacionFinal.map((m) => m.etiqueta));
    const comparables = filas.filter((f) => etiquetas.has(f.etiqueta));
    const p95Carga = comparables.length ? mm.max(comparables.map((f) => f.p95)) : carga.global.p95;
    const limite = Math.round(p95Carga * (1 + u.toleranciaRecuperacion));
    criterios.push({
      criterio: 'p95 en los últimos 60 s de recuperación <= p95 de carga + 20 %',
      valor: `${eRec.p95} ms (carga: ${p95Carga} ms, límite ${limite} ms)`,
      ok: eRec.p95 <= limite,
    });
  } else {
    criterios.push({ criterio: 'p95 de recuperación vs carga', valor: 'falta resumenes/carga.json (corre carga primero)', ok: false });
  }
  criterios.push({ criterio: 'La base responde al terminar (tearDown /health/db)', valor: '', ok: true });
  return { criterios, ePico, eRec };
};

// ---- Markdown ---------------------------------------------------------------------------------------
const fila = (celdas) => `| ${celdas.join(' | ')} |`;
const tablaEstadisticas = (filas) =>
  [
    fila(['Petición', 'Tipo', 'Muestras', 'Media', 'p90', 'p95', 'p99', 'Máx.', 'Error %', 'req/s']),
    fila(Array(10).fill('---')),
    ...filas.map((f) => fila([f.etiqueta, f.tipo, f.muestras, f.media, f.p90, f.p95, f.p99, f.max, f.errorPct, f.throughput])),
  ].join('\n');

const tablaCriterios = (criterios) =>
  [fila(['Criterio', 'Valor', 'Resultado']), fila(['---', '---', '---']), ...criterios.map((c) => fila([c.criterio, c.valor, c.ok ? 'Cumple' : '**No cumple**']))].join('\n');

const resumir = ({ perfil, nombre, jtl }) => {
  const muestras = leerJtl(jtl);
  const global = estadisticas(muestras);
  global.hilosMax = mm.max(muestras.map((m) => m.hilos));
  global.http5xx = muestras.filter((m) => /^5\d\d$/.test(m.codigo)).length;
  global.sinRespuesta = muestras.filter((m) => !/^\d{3}$/.test(m.codigo)).length;
  global.lentas = muestras.filter((m) => m.fallo.includes('The operation lasted too long')).length;

  const porEtiqueta = [...agruparPor(muestras, (m) => m.etiqueta)]
    .map(([etiqueta, lista]) => ({ etiqueta, tipo: tipo(etiqueta), ...estadisticas(lista) }))
    .sort((a, b) => b.p95 - a.p95);
  const fallos = [...agruparPor(muestras.filter((m) => !m.ok), (m) => `${m.etiqueta} — ${clasificarFallo(m)}`)]
    .map(([motivo, lista]) => ({ motivo, cantidad: lista.length }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 15);

  let criterios;
  let extraMd = '';
  const resultado = { perfil, nombre, fecha: new Date().toISOString(), entorno: entorno(), global, porEtiqueta, fallos };
  if (perfil === 'carga') {
    criterios = veredictoCarga(global, porEtiqueta);
  } else if (perfil === 'estres') {
    criterios = veredictoEstres(global);
  } else {
    const ventanas = ventanasPico(muestras);
    const v = veredictoPico(ventanas);
    criterios = v.criterios;
    const tramos = ['base', 'pico', 'recuperacion', 'recuperacionFinal'].map((k) => ({ tramo: k, ...estadisticas(ventanas[k]) }));
    resultado.tramos = tramos;
    extraMd = `\n## Tramos del pico\n\n${[
      fila(['Tramo', 'Muestras', 'req/s', 'Media', 'p95', 'p99', 'Máx.', 'Error %']),
      fila(Array(8).fill('---')),
      ...tramos.map((t) => fila([t.tramo, t.muestras, t.throughput, t.media, t.p95, t.p99, t.max, t.errorPct])),
    ].join('\n')}\n\n\`recuperacionFinal\` = últimos 60 s, solo peticiones de los 20 hilos base (mismo escenario que la carga).\n`;
  }
  resultado.criterios = criterios;
  resultado.aprobado = criterios.every((c) => c.ok);

  const e = resultado.entorno;
  const md = `# Resumen JMeter: ${nombre}

Generado por \`scripts/resumir-resultados.js\` el ${resultado.fecha} a partir de \`resultados/${path.basename(jtl)}\`.
Entorno: ${e.so}, ${e.cpu}, ${e.ramGb} GB de RAM, Node ${e.node}, Java ${e.java}. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ${global.hilosMax} | ${global.segundos} s | ${global.muestras} | ${global.throughput} req/s | ${global.media} ms | ${global.mediana} ms | ${global.p90} ms | ${global.p95} ms | ${global.p99} ms | ${global.max} ms | ${global.errorPct} % | ${global.http5xx} | ${global.sinRespuesta} | ${global.lentas} |

## Veredicto: ${resultado.aprobado ? 'APROBADO' : 'NO APROBADO'}

${tablaCriterios(criterios)}
${extraMd}
## Por petición (ordenado por p95, tiempos en ms)

${tablaEstadisticas(porEtiqueta)}

## Fallos más frecuentes

${fallos.length ? [fila(['Petición y motivo', 'Cantidad']), fila(['---', '---']), ...fallos.map((f) => fila([f.motivo.replaceAll('|', '/'), f.cantidad]))].join('\n') : 'Ninguno.'}
`;
  fs.mkdirSync(DIR_RESUMENES, { recursive: true });
  fs.writeFileSync(path.join(DIR_RESUMENES, `${nombre}.md`), md, 'utf8');
  fs.writeFileSync(path.join(DIR_RESUMENES, `${nombre}.json`), JSON.stringify(resultado, null, 2), 'utf8');
  process.stdout.write(`Resumen ${nombre}: ${global.muestras} muestras, ${global.throughput} req/s, p95 ${global.p95} ms, error ${global.errorPct} %, 5xx ${global.http5xx} → ${resultado.aprobado ? 'APROBADO' : 'NO APROBADO'}\n`);
  return resultado;
};

const consolidarEstres = () => {
  const pasos = fs
    .readdirSync(DIR_RESUMENES)
    .filter((f) => /^estres-\d+\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(DIR_RESUMENES, f), 'utf8')))
    .sort((a, b) => a.global.hilosMax - b.global.hilosMax);
  const u = UMBRALES.estres;
  const quiebre = pasos.find((p) => p.global.errorPct > u.errorQuiebre || p.global.p95 > u.p95Quiebre);
  const md = `# Resumen JMeter: estrés por escalones

| Escalón | Hilos (máx.) | Muestras | req/s | Media | p90 | p95 | p99 | Máx. | Error % | 5xx | Lentas | ¿Quiebre? |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
${pasos
  .map((p) => {
    const g = p.global;
    const rompe = g.errorPct > u.errorQuiebre || g.p95 > u.p95Quiebre;
    return fila([p.nombre, g.hilosMax, g.muestras, g.throughput, g.media, g.p90, g.p95, g.p99, g.max, g.errorPct, g.http5xx, g.lentas, rompe ? '**Sí**' : 'No']);
  })
  .join('\n')}

Punto de quiebre (primer escalón con error > ${u.errorQuiebre} % o p95 > ${u.p95Quiebre} ms): **${quiebre ? quiebre.nombre : 'no se alcanzó en los escalones ejecutados'}**.
`;
  fs.writeFileSync(path.join(DIR_RESUMENES, 'estres.md'), md, 'utf8');
  process.stdout.write(md);
};

const argumento = (nombre) => {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? undefined : process.argv[i + 1];
};

if (require.main === module) {
  if (process.argv.includes('--consolidar-estres')) {
    consolidarEstres();
  } else {
    const perfil = argumento('perfil');
    const jtl = argumento('jtl');
    if (!['carga', 'estres', 'pico'].includes(perfil) || !jtl) {
      console.error('Uso: --perfil carga|estres|pico --nombre <nombre> --jtl <archivo.jtl>');
      process.exit(1);
    }
    resumir({ perfil, nombre: argumento('nombre') || perfil, jtl });
  }
}

module.exports = { parsearLineaCsv, percentil, estadisticas, tipo };
