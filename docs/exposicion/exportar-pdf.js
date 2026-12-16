// Exporta docs/exposicion/presentacion.html a presentacion.pdf (una diapositiva 16:9 por página).
// Uso, desde la raíz del repositorio: node docs/exposicion/exportar-pdf.js
// Solo usa @playwright/test con Chromium, ya instalados para los E2E (npx playwright install chromium).
// Exporta en modo impresión y sin animaciones: todas las cifras con su valor final y la
// diapositiva 8 como rejilla de 6 capturas (no como galería).
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('@playwright/test');

(async () => {
  const carpeta = __dirname;
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  const pagina = await contexto.newPage();
  await pagina.goto(pathToFileURL(path.join(carpeta, 'presentacion.html')).href, { waitUntil: 'load' });
  await pagina.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
  await pagina.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : i.decode().catch(() => null)))));
  await pagina.pdf({
    path: path.join(carpeta, 'presentacion.pdf'),
    width: '1920px',
    height: '1080px',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  await navegador.close();
  console.log('PDF generado: docs/exposicion/presentacion.pdf');
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
