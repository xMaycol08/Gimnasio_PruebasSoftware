# Guía de exposición: segundo parcial

Guion para presentar el informe ([`informe-parcial-2.md`](informe-parcial-2.md)) en 15 a 20 minutos, con demo en vivo, un plan B y las preguntas probables. Los comandos salen de [`guia-replica.md`](guia-replica.md) y se ejecutan en PowerShell desde la raíz del repositorio. Donde aparece `***` va un valor del `.env` local, que nunca se muestra en pantalla.

## 1. Estructura y tiempos

*Tabla 1. Reparto de la exposición (18 minutos de contenido y 2 de margen).*

| # | Sección | Tiempo | Contenido | Expositor |
|---|---|---|---|---|
| 1 | Introducción, alcance y arquitectura | 1,5 min | El sistema (clientes, membresías, pagos, accesos), qué cambió respecto al parcial 1, objetivos y stack | Maycol Celi |
| 2 | Plan y trazabilidad | 1,5 min | 26 endpoints, 106 casos, 4 flujos E2E, matriz de 50 requisitos sin pendientes | Rubén Bustos |
| 3 | Corrección del parcial 1 y bug de hora | 2 min | Los 8 defectos; la fecha de negocio en `APP_TZ` (422 a las 19:00 → 201) | Rubén Bustos |
| 4 | Back con Jest y front con Vitest (demo) | 2,5 min | 537 pruebas con 98,09 % de cobertura y 455 con 100 %; TDD y AAA con un ejemplo | Andres Espinosa |
| 5 | E2E con Playwright (demo) | 2 min | Modo UI, FE-01 en vivo, reporte HTML; 102/102 en Chromium y Firefox | Andres Espinosa |
| 6 | La app en vivo | 1 min | Login, clientes, membresías, pagos, accesos y reportes con datos de ejemplo | Rubén Bustos |
| 7 | JMeter | 2,5 min | Carga aprobada, quiebre en 200 hilos, pico no aprobado y su causa (bcrypt en un solo hilo), carrera CP-ACC-13 corregida | Danny Tiupul |
| 8 | OWASP ZAP | 1,5 min | Hallazgos, el 500 del carácter NUL corregido, falsos positivos, 401 sin token | Danny Tiupul |
| 9 | SonarQube y CI | 2,5 min | Gate OK con 0 issues; tres jobs; lo que descubrió el CI (lint y EX-4) | Maycol Celi |
| 10 | Conclusiones, recomendaciones y cierre | 1 min | Las 5 conclusiones con cifras, recomendaciones y limitaciones | Maycol Celi |
| — | Preguntas | 2 min | Sección 4 de esta guía | Todos |

Reparto sugerido; el equipo puede cambiarlo. Carga aproximada: Maycol Celi 5 min, Rubén Bustos 4,5 min, Andres Espinosa 4,5 min y Danny Tiupul 4 min (18 min en total). Las diapositivas están en [`exposicion/presentacion.html`](exposicion/presentacion.html) y [`exposicion/presentacion.pdf`](exposicion/presentacion.pdf), con el mismo reparto.

**Atajos de las diapositivas.** Ábrelas en Chrome o Edge desde la carpeta del repositorio (las capturas se cargan desde `docs/img/`).

| Tecla | Acción |
|---|---|
| ← → (también Re Pág, Av Pág y Espacio) | Diapositiva anterior o siguiente |
| Inicio / Fin | Primera o última diapositiva |
| F | Pantalla completa |
| N | Notas del orador |
| Z o clic en una captura | Visor ampliado: clic o rueda para 1x / 2x y arrastrar; ← → otra imagen; Esc o clic fuera para cerrar |
| 1 a 6 | Pantalla de la galería de la diapositiva 8 |
| O | Vista general de las 15 diapositivas |
| T | Cronómetro con el tiempo total y el de la diapositiva (ámbar al pasarse del asignado) |
| ? | Panel con todos los atajos |

Para regenerar el PDF después de editarlas: `node docs/exposicion/exportar-pdf.js`, desde la raíz del repositorio. El PDF sale sin animaciones, con las cifras finales y la diapositiva 8 como rejilla de las 6 capturas.

## 2. Guion de la demo en vivo

Antes de empezar, con 3 terminales abiertas en la raíz del repositorio y el `.env` ya configurado. Un comando por línea.

**Terminal 1: base y API**

```powershell
docker compose up -d postgres
docker compose ps
npm run seed:admin
npm run dev
```

**Terminal 2: front**

```powershell
cd frontend
npm start
```

Abrir `http://localhost:4200`, iniciar sesión con el administrador (sin mostrar la contraseña) y recorrer clientes, pagos y accesos.

**Terminal 3: pruebas del back y del front**

```powershell
npm run test:cov
start coverage\lcov-report\index.html
cd frontend
npm run test:cov
start coverage\frontend\index.html
cd ..
```

**Playwright con interfaz** (detener antes `npm run dev` y `npm start`, o dejar que Playwright los reutilice):

```powershell
npm run e2e:ui
npm run e2e:demo
npm run e2e:reporte
```

En `e2e:ui`, elegir `02-flujo-completo.spec.ts` (FE-01) y ejecutarlo paso a paso. `e2e:demo` muestra FE-01 visible y lento. `e2e:reporte` abre el reporte en `http://localhost:9323`.

**JMeter** (solo abrir el plan y mostrar el árbol; no correr una carga en vivo):

```powershell
$env:JMETER_HOME = 'C:\ruta\apache-jmeter-5.6.3'
& "$env:JMETER_HOME\bin\jmeter.bat" -t pruebas\jmeter\gimnasio.jmx -q pruebas\jmeter\perfiles\carga.properties
start pruebas\jmeter\reportes\carga\index.html
start pruebas\jmeter\reportes\estres-200\index.html
```

**ZAP** (abrir el reporte ya generado; el escaneo activo tarda minutos y no se corre en vivo):

```powershell
start pruebas\zap\reportes\zap-despues.html
start pruebas\zap\reportes\zap-antes.html
```

Si se quiere mostrar la interfaz de ZAP: menú Inicio → ZAP 2.17.0 → *Import an OpenAPI Definition* → `pruebas\zap\openapi.json` (guía de réplica, fase 6, punto 6).

**SonarQube y GitHub Actions**

```powershell
start http://localhost:9000/dashboard?id=Gimnasio_PruebasSoftware
start https://github.com/xMaycol08/Gimnasio_PruebasSoftware/actions/runs/49042201691
```

**Al terminar:** Ctrl+C en las terminales 1 y 2. Postgres puede quedar corriendo.

## 3. Plan B si algo falla en vivo

*Tabla 2. Alternativas por punto de la demo.*

| Si falla | Qué mostrar en su lugar |
|---|---|
| Docker no levanta o el puerto 5433 está ocupado | `npm run start:memoria` (API sobre pg-mem, sin Docker) o las Figuras 1 a 4 del informe |
| La API o el front no arrancan (puertos 3000 o 4200 ocupados) | `Get-NetTCPConnection -LocalPort 3000 -State Listen`; si no se resuelve en 30 s, pasar a las capturas |
| Las pruebas tardan demasiado | Los reportes ya generados: `coverage\lcov-report\index.html` y `frontend\coverage\frontend\index.html` (Figuras 5 y 6) |
| Playwright no abre el navegador | `npm run e2e:reporte` con el último reporte (Figura 7) o el artefacto `reporte-playwright` de la corrida #39 |
| JMeter no abre (Java o memoria) | `pruebas\jmeter\reportes\carga\index.html`, las tablas de `docs\resultados-estres-jmeter.md` y las Figuras 8 y 9 |
| ZAP no abre | `pruebas\zap\reportes\zap-despues.html` y `docs\resultados-seguridad-zap.md` (Figura 10) |
| SonarQube no responde | Las Figuras 11 y 12 y la tabla de la fase 7, punto 5, de la guía de réplica |
| Sin internet para GitHub | La Figura 13 y la tabla 11 del informe |

Llevar el informe abierto en una pestaña y las imágenes de `docs/img/` en otra.

## 4. Preguntas probables y respuestas

1. **¿Por qué Vitest y no Karma o Jasmine?** Angular 22 trae el builder de pruebas con Vitest. Usa jsdom, mide la cobertura con v8 y es el mismo enfoque del laboratorio 3.
2. **¿Por qué Playwright?** Ejecuta el mismo código en Chromium y Firefox, espera automáticamente a que los elementos estén listos, levanta la API y el front con `webServer` y deja trazas, capturas y videos de los fallos. Es la herramienta del laboratorio 4.
3. **¿Qué es TDD y cómo se aplicó?** Rojo, verde y refactorización: primero una prueba que falla por la razón correcta, después el código mínimo y luego la mejora del diseño. Se aplicó en todo el front y en cada corrección del back. Por ejemplo, en el bug de hora fallaron 25 de 33 pruebas nuevas antes de tocar el código.
4. **¿Qué es AAA?** *Arrange, Act, Assert*: preparar los datos, ejecutar la acción y verificar el resultado, en tres bloques separados de cada prueba.
5. **¿Por qué el 90 % de cobertura?** Es el criterio del parcial (CA-1 y CA-2). Está configurado como umbral en `jest.config.js` y `angular.json`, así que el comando y el CI fallan si baja. Se obtuvo 98,09 % de sentencias en el back y 100 % en el front, sin agregar exclusiones.
6. **¿La cobertura alta garantiza que no haya defectos?** No. Indica qué código se ejecutó, no que se haya verificado bien. Por eso se combinó con pruebas de valores límite, E2E, rendimiento y seguridad, que encontraron defectos que la cobertura no mostraba (la carrera de doble entrada y el carácter NUL).
7. **¿Qué es un falso positivo de ZAP? Den un ejemplo.** Una alerta que, al analizarla, no es una vulnerabilidad. El *Path Traversal* en `POST /api/membresias`: ZAP compara dos respuestas que difieren porque cada POST crea una membresía nueva o da 409, no porque se lea un archivo. El back no usa la entrada para abrir archivos y la propia alerta tiene confianza baja.
8. **¿Qué falló en el estrés y por qué?** El perfil de pico: 91,87 % de error cuando 280 hilos inician sesión en 5 s. Cada login ejecuta bcrypt (unos 64 ms de CPU) en el único hilo de Node, así que 280 logins suman unos 18 s en serie. No hubo 5xx ni datos inconsistentes, y el sistema se recuperó de inmediato. El escalón de 400 hilos no se pudo medir porque se agotó la memoria del equipo.
9. **¿Cuál fue el punto de quiebre?** 200 hilos: 9,34 % de error y p95 de 2 245 ms, por encima de los límites de 5 % y 2 000 ms.
10. **¿Qué defecto encontró JMeter?** Una carrera en la entrada: 20 entradas simultáneas del mismo cliente daban 3 respuestas 500, porque el error de unicidad `23505` no se traducía. Se corrigió con TDD y ahora da 1 × 201 y 19 × 409.
11. **¿Qué descubrió el CI?** Dos dependencias del entorno local. El lint del back entraba en `frontend/` y necesitaba `typescript-eslint`, que solo existía en local (corrida #37). Y la prueba CP-ACC-07 dependía de una membresía sobrante de la base local (corrida #38). La corrida #39 quedó en verde.
12. **¿Por qué la base local ocultaba el fallo de EX-4?** Conservaba una membresía de corridas anteriores, así que el formulario de pagos siempre mostraba el selector. En el CI la base empieza vacía y, sin membresías, el formulario muestra un aviso. En local la prueba pasó 10 de 10 veces, incluso con la CPU cargada.
13. **¿Qué son las excepciones EX-1 a EX-4?** Los únicos cambios a pruebas existentes, autorizados de forma expresa y documentados en el plan (sección 8.3). Ninguno cambia lo que verifica la prueba: dos por reglas de SonarQube, uno por el bug de hora corregido y uno por la dependencia de datos.
14. **¿Cómo se protegen los secretos?** El `.env` no se versiona; el JWT de ZAP y las credenciales de JMeter entran por variables de entorno; el token de SonarQube se lee de `SONAR_TOKEN`; en el CI se usan secretos de GitHub y un `JWT_SECRET` aleatorio en cada corrida.
15. **¿Por qué JMeter y ZAP no están en el CI?** Tardan entre 5 y 20 minutos por perfil, sus números solo valen en una máquina estable y el escaneo activo ataca la API a propósito. Se ejecutan a demanda con sus scripts.

## 5. Checklist del día antes

- [ ] Docker Desktop abierto y `docker compose ps` con `gimnasio_postgres` en *healthy*.
- [ ] SonarQube arriba (`sonarqube` y `sonarqube_db` en `docker ps`) y `http://localhost:9000` muestra el gate en OK.
- [ ] Base limpia: `npm run e2e:limpiar -- --contar` da 0 clientes, 0 pagos y 0 accesos de prueba.
- [ ] `.env` presente, con `APP_TZ=America/Guayaquil`; nada del `.env` visible en pantalla.
- [ ] `$env:SONAR_TOKEN` y `$env:JMETER_HOME` definidos en la terminal de la demo; el token de SonarQube sigue vigente.
- [ ] Rama `feat/parcial-2` actualizada (`git status` limpio) y PR hacia `main` abierto.
- [ ] Corrida #39 de GitHub Actions en verde y accesible.
- [ ] Reportes generados: `coverage\lcov-report`, `frontend\coverage\frontend`, `e2e\playwright-report`, `pruebas\jmeter\reportes\carga`, `pruebas\zap\reportes\zap-despues.html`.
- [ ] Capturas de `docs/img/` listas y revisadas, sin secretos.
- [ ] Puertos 3000, 4200 y 9323 libres antes de empezar.
- [ ] Ensayo completo cronometrado (15 a 20 minutos) con el reparto de la tabla 1.
