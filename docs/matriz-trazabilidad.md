# Matriz de trazabilidad: segundo parcial

Relaciona cada requisito con sus casos de prueba ([`plan-pruebas-parcial-2.md`](plan-pruebas-parcial-2.md), sección 3), la herramienta, el archivo donde está o estará la prueba y su estado al 2026-12-12, con las fases F0 a F8 de la hoja de ruta del plan (sección 7): F2 (back con JWT, seguridad y Docker), F3 (front base con clientes y membresías), F4 (front de pagos, accesos y reportes) y F5 (E2E con Playwright) cerradas, F6 (JMeter y OWASP ZAP) cerrada y F7 (bug de hora, cobertura, SonarQube y CI) cerrada: no queda ningún caso en «Pendiente».

- **Existe (Fn)** con herramienta Vitest: la prueba está en `frontend/src/app/` y corre con `cd frontend; npm run test:cov`; *n* es la fase en que se escribió.
- **Existe**: la prueba está en `tests/` y corre con `npm test` (o en `docs/postman/` y corre con `npm run test:postman`).
- **Pendiente (Fn)**: se escribe en la fase *n* de la hoja de ruta (F5 Playwright, F6 JMeter y ZAP, F7 cobertura, SonarQube y CI, F8 informe).
- **Existe (F6)** con herramienta JMeter u OWASP ZAP: el plan está en `pruebas/jmeter/` o `pruebas/zap/` y corre por CLI con `pruebas/jmeter/scripts/ejecutar-perfil.ps1` o `pruebas/zap/scripts/ejecutar-zap.ps1`; los resultados están en `docs/resultados-estres-jmeter.md` y `docs/resultados-seguridad-zap.md`.
- **Existe (F5)** con herramienta Playwright: la prueba está en `e2e/tests/` y corre en Chromium y Firefox con `npm run e2e` (raíz).
- Rutas del front relativas a `frontend/src/app/`; rutas E2E relativas a `e2e/tests/`.

## 1. Requisitos funcionales

### Sistema y autenticación

| Requisito | Endpoint | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|---|
| RF-SYS-01 La API informa su estado y el de la base | E01, E02 | CP-SYS-01, 02, 03 | Jest + Supertest | `tests/app.test.js` | Existe |
| RF-SYS-01 | E01, E02 | CP-SYS-01, 02 (smoke bajo carga y `/health/db` al terminar) | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupos `02 Consultas` y `99 tearDown`) | Existe (F6) |
| RF-SYS-02 Rutas inexistentes y JSON mal formado responden en JSON | E26 | CP-SYS-04, 05 | Jest + Supertest | `tests/app.test.js` | Existe |
| RF-AUTH-01 El administrador inicia sesión con correo y contraseña y recibe un JWT | E03 | CP-AUTH-01 a 04, 10 | Jest | `tests/auth/auth.validaciones.test.js`, `auth.token.test.js`, `auth.servicio.test.js`, `auth.router.test.js`, `auth.semilla.test.js`, `auth.repositorio.test.js`, `tests/integracion/auth.integracion.test.js` | Existe |
| RF-SYS-03 Una sola zona horaria de negocio configurable (`APP_TZ`); la API no arranca con una zona inválida | — | CP-SYS-11 | Jest | `tests/shared/fechaNegocio.test.js`, `tests/config/zonaNegocio.arranque.test.js` | Existe (F7) |
| RF-AUTH-01 | E03 | CP-AUTH-01 a 04 | Postman / newman | `docs/postman/00-base.postman_collection.json` | Existe |
| RF-AUTH-01 | E03 | CP-AUTH-01 (login bajo carga, costo de bcrypt) | JMeter | `pruebas/jmeter/gimnasio.jmx` (setUp y grupo `04 Login`) | Existe (F6) |
| RF-AUTH-02 Toda ruta `/api/*` salvo el login exige un JWT válido | E04 a E25 | CP-AUTH-05 a 08 | Jest + Supertest | `tests/auth/auth.middleware.test.js`, `tests/auth/auth.token.test.js`, `tests/integracion/auth.integracion.test.js` | Existe |
| RF-AUTH-02 | E04 | CP-AUTH-05, 06, 08 | Postman / newman | `docs/postman/00-base.postman_collection.json` (las 7 colecciones envían el Bearer) | Existe |
| RF-AUTH-04 Límite de intentos fallidos de login | E03 | CP-AUTH-09 | Jest + Supertest | `tests/seguridad/rate-limit.test.js` | Existe |
| RF-AUTH-02 | E01 a E25 | CP-AUTH-05 (cada operación sin token → 401; `/health*` → 200) | ZAP | `pruebas/zap/gimnasio-zap-sin-token.yaml`, `pruebas/zap/openapi.json` | Existe (F6) |
| RF-AUTH-02 | E04, E08 | CP-AUTH-05, 06, CP-SYS-04, 10 (errores controlados bajo carga: 401, 400, 404) | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupo `05 Casos erróneos`) | Existe (F6) |
| RF-AUTH-03 El front guarda la sesión, adjunta el token y protege las rutas | — | CP-AUTH-11 a 16 | Vitest | `features/auth/login/login.spec.ts`, `core/auth/auth.service.spec.ts`, `core/auth/auth.interceptor.spec.ts`, `core/auth/auth.guard.spec.ts`, `app.spec.ts` (rutas reales con guards) | Existe (F3) |
| RF-AUTH-03 | E03 a E13 | Traducción de 400/401/404/409/413/422/429/5xx a mensajes en español | Vitest | `core/http/mensaje-error.spec.ts`, `core/http/api.service.spec.ts` | Existe (F3) |
| RF-AUTH-03 | E03, E04 | CP-AUTH-11, 15, 16, 17, 18 (login y logout sin volver con «atrás», credenciales malas y usuario inexistente con el mismo mensaje, 5 rutas protegidas sin sesión, token manipulado → 401 → login con aviso, sesión vencida) | Playwright | `01-login.spec.ts`, `02-flujo-completo.spec.ts` | Existe (F5) |

### Clientes

| Requisito | Endpoint | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|---|
| RF-CLI-01 Registrar cliente con nombre, cédula ecuatoriana, teléfono opcional y correo | E06 | CP-CLI-05, 06, 07, 11, 12, 13 | Jest | `tests/cliente/cliente.validaciones.test.js`, `tests/cliente/cliente.router.test.js` | Existe |
| RF-CLI-01 | E06 | CP-CLI-08, 09, 10 (provincia 00/25/29/31, tercer dígito 6 y 9, prefijo 30 y límites 01/24), CP-CLI-12 (correo de 120 sí y 121 no) | Jest | `tests/cliente/cliente.validaciones.limites.test.js` | Existe (F7) |
| RF-CLI-01 | E06 | CP-CLI-05, 06, 07, 08, 09, 10, 11, 12, 13, 22, 23 | Vitest | `shared/validadores/cedula.validator.spec.ts`, `correo.validator.spec.ts`, `telefono.validator.spec.ts`, `texto.validator.spec.ts`, `features/clientes/cliente.service.spec.ts`, `features/clientes/cliente-form/cliente-form.spec.ts` | Existe (F3) |
| RF-CLI-01, 02 | E05, E06 | CP-CLI-02, 05 (alta con CSV de cédulas válidas), CP-CLI-06 (400), CP-CLI-14 (409) | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupos `01 Recepción` y `05 Casos erróneos`), `pruebas/jmeter/datos/clientes.csv` | Existe (F6) |
| RF-CLI-02 No se repiten cédula ni correo (sin distinguir mayúsculas) | E06, E07 | CP-CLI-14, 15, 17 | Jest | `tests/cliente/cliente.servicio.test.js`, `tests/cliente/cliente.repositorio.test.js`, `tests/integracion/flujo.integracion.test.js` | Existe |
| RF-CLI-01 | E06 | CP-CLI-05, 06, 07, 11, 12, 13 (errores bajo cada campo y «Guardar» deshabilitado; versión válida al corregir) | Playwright | `02-flujo-completo.spec.ts`, `04-flujo-catalogo.spec.ts`, `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` | Existe (F5) |
| RF-CLI-02 | E06, E07 | CP-CLI-14, 15, 23 (cédula repetida sin perder lo escrito, correo repetido en mayúsculas al crear y al editar) | Playwright | `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` | Existe (F5) |
| RF-CLI-03 Actualizar cliente | E07 | CP-CLI-16, 17, 18 | Jest | `tests/cliente/cliente.router.test.js`, `tests/cliente/cliente.servicio.test.js` | Existe |
| RF-CLI-03 | E07 | CP-CLI-16, 17, 18 | Vitest | `features/clientes/cliente.service.spec.ts`, `features/clientes/cliente-form/cliente-form.spec.ts` | Existe (F3) |
| RF-CLI-03 | E07 | CP-CLI-16 | Playwright | `04-flujo-catalogo.spec.ts` | Existe (F5) |
| RF-CLI-04 Consultar y listar clientes | E04, E05 | CP-CLI-01 a 04 | Jest | `tests/cliente/cliente.router.test.js`, `tests/cliente/cliente.servicio.test.js` | Existe |
| RF-CLI-04 | E04, E05 | CP-CLI-01 (lista, búsqueda, carga, vacío y error) | Vitest | `features/clientes/cliente.service.spec.ts`, `features/clientes/clientes-lista/clientes-lista.spec.ts` | Existe (F3) |
| RF-CLI-05 Eliminar cliente sin pagos ni accesos | E08 | CP-CLI-19, 20, 21 | Jest | `tests/cliente/cliente.router.test.js`, `tests/cliente/cliente.servicio.test.js` | Existe |
| RF-CLI-05 | E08 | CP-CLI-19, 20 (FK real: cliente con pagos y cliente solo con accesos → 409; sin dependencias → 204) | Jest + pg-mem | `tests/integracion/integridad.integracion.test.js` | Existe (F7) |
| RF-CLI-05 | E08 | CP-CLI-19, 20 (con diálogo de confirmación) | Vitest | `features/clientes/cliente.service.spec.ts`, `features/clientes/clientes-lista/clientes-lista.spec.ts`, `shared/ui/dialogo-confirmacion/dialogo-confirmacion.spec.ts` | Existe (F3) |
| RF-CLI-04 | E04, E05 | CP-CLI-01 (búsqueda sin tildes ni mayúsculas, «Sin resultados»), CP-CLI-04 (404 al editar), CP-SYS-10 (id fuera de rango → 400) | Playwright | `04-flujo-catalogo.spec.ts`, `05-flujo-errores.spec.ts` | Existe (F5) |
| RF-CLI-05 | E08 | CP-CLI-19, 20 | Playwright | `04-flujo-catalogo.spec.ts` | Existe (F5) |

### Membresías

| Requisito | Endpoint | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|---|
| RF-MEM-01 Crear membresía con nombre único (1-30), precio > 0 y < 1 000 000, duración entera > 0 | E09 | CP-MEM-01, 02, 05, 06, 07 | Jest | `tests/membresia/membresia.validaciones.test.js`, `tests/membresia/membresia.router.test.js`, `tests/membresia/membresia.servicio.recuperados.test.js` | Existe |
| RF-MEM-01 | E09 | CP-MEM-03, 04, 05, 06 (precio 1 000 000 / 999 999,99 / 0,01, precio no numérico, duración 0 y −1, nombre vacío, 30 y 31 caracteres) | Jest | `tests/membresia/membresia.validaciones.limites.test.js` | Existe (F7) |
| RF-MEM-01, 04 | E09, E13 | CP-MEM-07 (nombre repetido con otras mayúsculas → 409), CP-MEM-14 (membresía con pagos → 409) | Jest + pg-mem | `tests/integracion/integridad.integracion.test.js` | Existe (F7) |
| RF-MEM-01 | E09 | CP-MEM-01, 02, 03, 04, 05, 06, 07, 15 | Vitest | `shared/validadores/numero.validator.spec.ts`, `texto.validator.spec.ts`, `features/membresias/membresia.service.spec.ts`, `features/membresias/membresia-form/membresia-form.spec.ts` | Existe (F3) |
| RF-MEM-01 | E09 | CP-MEM-01, 02, 05, 06, 07, 15 (nombre a minúsculas, precio 0 y negativo, duración 0, nombre vacío, duplicado con otras mayúsculas) | Playwright | `02-flujo-completo.spec.ts`, `04-flujo-catalogo.spec.ts`, `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` | Existe (F5) |
| RF-MEM-02, 03 | E10 a E12 | CP-MEM-08, 10, 11 (búsqueda en mayúsculas, 404 al editar, editar precio) | Playwright | `04-flujo-catalogo.spec.ts`, `05-flujo-errores.spec.ts` | Existe (F5) |
| RF-MEM-02 Consultar y listar membresías | E10, E11 | CP-MEM-08, 09, 10 | Jest | `tests/membresia/membresia.router.test.js`, `tests/membresia/membresia.router.recuperados.test.js` | Existe |
| RF-MEM-02 | E10, E11 | CP-MEM-08 | Vitest | `features/membresias/membresia.service.spec.ts`, `features/membresias/membresias-lista/membresias-lista.spec.ts` | Existe (F3) |
| RF-MEM-03 | E12 | CP-MEM-11, 12 | Vitest | `features/membresias/membresia.service.spec.ts`, `features/membresias/membresia-form/membresia-form.spec.ts` | Existe (F3) |
| RF-MEM-03 Actualizar membresía | E12 | CP-MEM-11, 12 | Jest | `tests/membresia/membresia.router.recuperados.test.js`, `tests/membresia/membresia.servicio.test.js` | Existe |
| RF-MEM-04 Eliminar membresía sin pagos | E13 | CP-MEM-13, 14 | Jest | `tests/membresia/membresia.router.test.js`, `tests/membresia/membresia.servicio.test.js` | Existe |
| RF-MEM-04 | E13 | CP-MEM-13, 14 | Vitest | `features/membresias/membresia.service.spec.ts`, `features/membresias/membresias-lista/membresias-lista.spec.ts` | Existe (F3) |
| RF-MEM-04 | E13 | CP-MEM-13, 14 | Playwright | `04-flujo-catalogo.spec.ts` | Existe (F5) |

### Pagos

| Requisito | Endpoint | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|---|
| RF-PAG-01 Registrar pago válido que calcula el vencimiento (con renovación anticipada) | E14 | CP-PAG-01, 02, 03, 04, 05 | Jest | `tests/pago/pago.servicio.test.js`, `tests/pago/pago.validaciones.test.js`, `tests/pago/pago.router.test.js`, `tests/integracion/flujo.integracion.test.js` | Existe |
| RF-PAG-01 | E14, E16 | CP-PAG-01, 02, 03, 04, 05, 15 (monto automático, vencimiento estimado, renovación anticipada, validaciones y errores 400/404) | Vitest | `features/pagos/pago.service.spec.ts`, `features/pagos/pago-form/pago-form.spec.ts`, `shared/validadores/numero.validator.spec.ts`, `shared/validadores/fecha.validator.spec.ts`, `shared/utilidades/fechas.spec.ts` | Existe (F4) |
| RF-PAG-01 | E14, E16 | CP-PAG-01, 02, 03, 04, 05, 15 (monto automático, vencimiento estimado y real, renovación encadenada, validaciones, cliente eliminado → 404) | Playwright | `02-flujo-completo.spec.ts`, `03-flujo-pagos.spec.ts`, `05-flujo-errores.spec.ts` | Existe (F5) |
| RF-PAG-01, 04, 05 | E14, E15, E16 | CP-PAG-01, 08, 10 | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupos `01 Recepción`, `02 Consultas` y `07 Pico`) | Existe (F6) |
| RF-PAG-02 El monto es igual al precio y no hay pagos duplicados | E14 | CP-PAG-06, 07 | Jest | `tests/pago/pago.servicio.test.js`, `tests/pago/pago.router.test.js` | Existe |
| RF-PAG-02 | E14 | CP-PAG-06, 07 (422 y 409 visibles sin perder lo escrito) | Vitest | `features/pagos/pago.service.spec.ts`, `features/pagos/pago-form/pago-form.spec.ts` | Existe (F4) |
| RF-PAG-02 | E14 | CP-PAG-06, 07 | Playwright | `05-flujo-errores.spec.ts`, `03-flujo-pagos.spec.ts` | Existe (F5) |
| RF-PAG-03 Cambiar el estado según las transiciones permitidas | E18 | CP-PAG-12, 13, 14 | Jest | `tests/pago/pago.servicio.test.js`, `tests/pago/pago.router.test.js`, `tests/integracion/flujo.integracion.test.js` | Existe |
| RF-PAG-03 | E18 | CP-PAG-12, 13, 14 (marcar pagado, anular con confirmación, solo transiciones permitidas, 404/422 visibles) | Vitest | `features/pagos/pago.service.spec.ts`, `features/pagos/pagos-lista/pagos-lista.spec.ts`, `features/pagos/estado-pago.spec.ts`, `shared/ui/dialogo-confirmacion/dialogo-confirmacion.spec.ts` | Existe (F4) |
| RF-PAG-03 | E18 | CP-PAG-12, 13 (marcar pagado, anular con diálogo y cancelar, ANULADO → PAGADO 422) | Playwright | `03-flujo-pagos.spec.ts` | Existe (F5) |
| RF-PAG-05 | E16 | CP-PAG-10 (el día del vencimiento sigue vigente) | Playwright | `06-regresion.spec.ts` | Existe (F5) |
| RF-PAG-04 Consultar y listar pagos | E15, E17 | CP-PAG-08, 09 | Jest | `tests/pago/pago.router.test.js`, `tests/pago/pago.servicio.test.js` | Existe |
| RF-PAG-04 | E15 | CP-PAG-08 (lista con estado PAGADO/PENDIENTE/ANULADO/Vencido, búsqueda, carga, vacío y error) | Vitest | `features/pagos/pago.service.spec.ts`, `features/pagos/pagos-lista/pagos-lista.spec.ts`, `features/pagos/estado-pago.spec.ts` | Existe (F4) |
| RF-PAG-05 Consultar la vigencia de un cliente (límites incluidos) | E16 | CP-PAG-10, 11 | Jest | `tests/pago/pago.vigencia.test.js`, `tests/pago/pago.vigencia.limites.test.js`, `tests/pago/pago.router.test.js` | Existe |
| RF-PAG-05 | E16 | CP-PAG-10, 11 | Vitest | `features/pagos/pago.service.spec.ts`, `features/pagos/estado-pago.spec.ts` (el día del vencimiento sigue vigente) | Existe (F4) |

### Accesos

| Requisito | Endpoint | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|---|
| RF-ACC-01 Registrar entrada solo con membresía vigente y sin entrada abierta | E19 | CP-ACC-01, 04, 05, 06, 07, 08 | Jest | `tests/acceso/acceso.servicio.test.js`, `tests/acceso/acceso.validaciones.test.js`, `tests/acceso/acceso.router.test.js`, `tests/integracion/flujo.integracion.test.js` | Existe |
| RF-ACC-01 | E19 | CP-ACC-13 (20 entradas simultáneas del mismo cliente: una 201 y el resto 409; antes 3 × 500) | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupo `06 Carrera` y verificación en `99 tearDown`) | Existe (F6) |
| RF-ACC-01 | E19 | CP-ACC-13 (el 23505 del índice único se traduce a 409) | Jest | `tests/acceso/acceso.servicio.test.js` | Existe (F6) |
| RF-ACC-01 | E19 | CP-ACC-08 (doble entrada 409 bajo carga) | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupo `05 Casos erróneos`) | Existe (F6) |
| RF-ACC-01 | E19 | CP-ACC-01, 04, 06, 07, 08, 14 (rechazos 404/409/422 con título claro y enlace a registrar el pago) | Vitest | `features/accesos/acceso.service.spec.ts`, `features/accesos/control-acceso/control-acceso.spec.ts` | Existe (F4) |
| RF-ACC-01 | E19 | CP-ACC-01, 06, 07, 08, 14 (sin pago, pendiente, anulado y vencido → 422 con enlace al pago; doble entrada 409; cliente eliminado 404) | Playwright | `02-flujo-completo.spec.ts`, `03-flujo-pagos.spec.ts`, `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` | Existe (F5); CP-ACC-07 «sin pagos» crea su propia membresía desde la F7 (excepción EX-4, plan 8.3) |
| RF-ACC-05 La vigencia se evalúa con la fecha de negocio (zona `APP_TZ`, por defecto America/Guayaquil), no con el día UTC | E19 | CP-ACC-15 (18:59, 19:00 y 23:59 del día del vencimiento → 201; 00:00 del día siguiente → 422), con `TZ=UTC` y `TZ=America/Guayaquil` | Jest (+ pg-mem) | `tests/acceso/acceso.zonaHoraria.test.js`, `tests/integracion/zonaHoraria.integracion.test.js` | Existe (F7) |
| RF-ACC-02 Registrar salida y calcular la permanencia en minutos | E20 | CP-ACC-02, 03, 09, 10 | Jest | `tests/acceso/acceso.servicio.test.js`, `tests/acceso/acceso.permanencia.test.js`, `tests/acceso/acceso.router.test.js` | Existe |
| RF-ACC-02 | E20 | CP-ACC-02, 09, 10 (salida desde el selector o desde «Dentro ahora», permanencia en minutos) | Vitest | `features/accesos/acceso.service.spec.ts`, `features/accesos/control-acceso/control-acceso.spec.ts` | Existe (F4) |
| RF-ACC-02 | E20 | CP-ACC-02, 09 (permanencia en minutos, 90 min simulados; salida sin entrada 409) | Playwright | `02-flujo-completo.spec.ts`, `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` | Existe (F5) |
| RF-ACC-02, 03, 04 | E20, E21, E22 | CP-ACC-02, 11, 12 | JMeter | `pruebas/jmeter/gimnasio.jmx` (grupos `01 Recepción`, `02 Consultas` y `07 Pico`) | Existe (F6) |
| RF-ACC-03, 04 | E21, E22 | CP-ACC-11, 12 («Dentro ahora» e historial filtrado por cliente) | Playwright | `02-flujo-completo.spec.ts`, `06-regresion.spec.ts` | Existe (F5) |
| RF-ACC-03 Ver quién está dentro | E21 | CP-ACC-11 | Jest | `tests/acceso/acceso.servicio.test.js`, `tests/acceso/acceso.router.test.js` | Existe |
| RF-ACC-03 | E21 | CP-ACC-11 | Vitest | `features/accesos/acceso.service.spec.ts`, `features/accesos/control-acceso/control-acceso.spec.ts` | Existe (F4) |
| RF-ACC-04 Historial de accesos con filtro por cliente | E22 | CP-ACC-12 | Jest | `tests/acceso/acceso.router.test.js`, `tests/acceso/acceso.servicio.test.js` | Existe |
| RF-ACC-04 | E22 | CP-ACC-12 (estado abierto/cerrado, permanencia, filtro por cliente en el back) | Vitest | `features/accesos/acceso.service.spec.ts`, `features/accesos/control-acceso/control-acceso.spec.ts` | Existe (F4) |

### Reportes

| Requisito | Endpoint | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|---|
| RF-REP-01 Clientes por vencer | E23 | CP-REP-01, 02 | Jest | `tests/reporte-vencimientos/reporte.vencimientos.servicio.test.js`, `tests/reporte-vencimientos/reporte.vencimientos.router.test.js` | Existe |
| RF-REP-02 Clientes morosos con motivo | E24 | CP-REP-03, 04 | Jest | (mismos archivos) | Existe |
| RF-REP-03 Asistencia por rango | E25 | CP-REP-05, 06 | Jest | `tests/reporte-asistencia/reporte.asistencia.servicio.test.js`, `tests/reporte-asistencia/reporte.asistencia.router.test.js` | Existe |
| RF-REP-04 La asistencia cuenta cada visita en su fecha de negocio | E25 | CP-REP-09 (visitas nocturnas; rango por defecto a las 19:00) | Jest (+ pg-mem) | `tests/reporte-asistencia/reporte.asistencia.zonaHoraria.test.js`, `tests/integracion/zonaHoraria.integracion.test.js` | Existe (F7) |
| RF-REP-01..03 Los reportes reflejan los datos reales | E23, E25 | CP-REP-07 | Jest + pg-mem | `tests/integracion/flujo.integracion.test.js` | Existe |
| RF-REP-01, 02 | E23, E24 | CP-REP-01, 02, 03, 04, 08 (filtros días y fecha, motivo del moroso, estados vacíos, validación sin llamar a la API) | Vitest | `features/reportes/reporte.service.spec.ts`, `features/reportes/reporte-vencimientos/reporte-vencimientos.spec.ts`, `features/reportes/reportes.spec.ts` | Existe (F4) |
| RF-REP-03 | E25 | CP-REP-05, 06, 08 (últimos 30 días por defecto, rango ≤ 366 días, desde ≤ hasta) | Vitest | `features/reportes/reporte.service.spec.ts`, `features/reportes/reporte-asistencia/reporte-asistencia.spec.ts`, `shared/validadores/fecha.validator.spec.ts` | Existe (F4) |
| RF-REP-01..03 | E23 a E25 | CP-REP-01, 02, 03, 06, 07, 08 (cliente en por vencer y en asistencia tras pagar y entrar, «Vence hoy» sin ser moroso, validaciones sin llamar a la API) | Playwright | `02-flujo-completo.spec.ts`, `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` | Existe (F5) |

## 2. Requisitos no funcionales

| Requisito | Casos | Herramienta | Archivo | Estado |
|---|---|---|---|---|
| RNF-COB-01 Cobertura del back ≥ 90 % | todos los UB e IB | Jest `--coverage` | `jest.config.js` (umbral 90 %), `coverage/lcov.info` | Existe (F7): 537 pruebas en 63 archivos; 98,09 / 96,68 / 97,90 / 98,04 % (statements / branches / functions / lines), con `TZ=UTC` y `TZ=America/Guayaquil` |
| RNF-COB-02 Cobertura del front ≥ 90 % | todos los UF | Vitest (builder de Angular) | `frontend/angular.json` (umbrales 90 % en las 4 métricas) | Existe (F7): 455 pruebas en 36 archivos, 100 % en las cuatro métricas; emite `frontend/coverage/frontend/lcov.info` con rutas desde la raíz (F4 cerró con 444, F3 con 249) |
| RNF-CAL-02 `ng lint` del front sin errores (CA-5) | — | angular-eslint | `frontend/eslint.config.js`, `frontend/angular.json` (target `lint`), `npm run lint` | Existe (F4): 0 errores |
| RNF-CAL-01 Quality gate de SonarQube en OK | — | SonarQube 26.9 (*Sonar way*) | `sonar-project.properties` (`src` y `frontend/src`, dos `lcov`) | Existe (F7): cobertura 98,7 % (back 97,6 %, front 100 %), 0 bugs, 0 vulnerabilidades, 0 hotspots, duplicación 0,5 %; gate OK con 0 issues. Los 2 últimos (`S5976` en `mensaje-error.spec.ts`, `S6822` en `shell.html`) se corrigieron con las excepciones autorizadas EX-1 y EX-2 (plan, sección 8.3) |
| RNF-ACC-01 Los mensajes de estado usan `<output>` (rol `status` implícito; hallazgo `Web:S6819` de Sonar) | — | Vitest | `accesibilidad-estado.spec.ts` | Existe (F7): 11 pruebas (9 pantallas de carga, aviso de sesión y mensaje de éxito) |
| RNF-CI-01 CI con jobs `back`, `front` y `e2e` (Postgres como *service container*, Chromium y Firefox, reporte como artefacto) | todos | GitHub Actions | `.github/workflows/ci.yml` | Existe (F7): YAML validado en local y comandos cotejados con los `package.json`; la primera corrida en GitHub queda por comprobar (guía F7 §6). JMeter y ZAP no van en el CI (largas, a demanda) |
| RNF-REN-01 Carga: 50 usuarios, error 0 %, p95 dentro del umbral | sección 5 del plan | JMeter | `pruebas/jmeter/gimnasio.jmx`, `perfiles/carga.properties`, `pruebas/jmeter/resumenes/carga.md` | Existe (F6): aprobado: 85,07 req/s, p95 311 ms, error 0 %, 0 × 5xx (antes de corregir CP-ACC-13: 3 × 500) |
| RNF-REN-02 Estrés: punto de quiebre documentado y recuperación | sección 5 del plan | JMeter | `perfiles/estres.properties`, `pruebas/jmeter/resumenes/estres*.md` | Existe (F6): punto de quiebre en 200 hilos (pool 30: error 0,25 / 9,34 / 26,06 % en 100/200/300; pool 10: 1,86 / 12,78 / 28,41 %), 0 × 5xx; 400 hilos interrumpido por memoria del equipo, no necesario |
| RNF-REN-04 El pool de conexiones a PostgreSQL es configurable (`DB_POOL_MAX`) | hallazgo de estrés | Jest | `tests/config/db.pool.test.js` | Existe (F6) |
| RNF-REN-03 Pico: error ≤ 5 % y recuperación | sección 5 del plan | JMeter | `perfiles/pico.properties`, `pruebas/jmeter/resumenes/pico*.md` | Existe (F6): no aprobado: 91,87 % de error en la ráfaga de 300 hilos (logins con bcrypt saturan el hilo de Node); recuperación inmediata (p95 8 ms), 0 × 5xx; riesgo documentado |
| RNF-SEG-01 Cabeceras seguras, sin `X-Powered-By` | CP-SYS-06 | Jest + Supertest / ZAP | `tests/seguridad/cabeceras.test.js` / `pruebas/zap/gimnasio-zap.yaml` | Existe (Jest) · Existe (F6, ZAP) |
| RNF-SEG-02 CORS solo para el front | CP-SYS-07, 08 | Jest + Supertest / ZAP | `tests/seguridad/cors.test.js` / `pruebas/zap/gimnasio-zap.yaml` | Existe (Jest) · Existe (F6, ZAP) |
| RNF-SEG-03 Límite de intentos de login y de tamaño de cuerpo | CP-AUTH-09, CP-SYS-09 | Jest + Supertest / ZAP | `tests/seguridad/rate-limit.test.js`, `tests/seguridad/limites.test.js`, `tests/config/seguridad.test.js` / `pruebas/zap/gimnasio-zap.yaml` | Existe (Jest) · Existe (F6, ZAP) |
| RNF-SEG-04 Errores sin 500 por entradas fuera de rango o con caracteres no admitidos | CP-SYS-10, CP-SEG-ZAP-01 (carácter NUL, 22021, hallazgo de ZAP en F6) | Jest / ZAP | `tests/seguridad/limites.test.js` (verificado además contra Docker) / `pruebas/zap/gimnasio-zap.yaml` | Existe (Jest) · Existe (F6, ZAP) |
| RNF-INF-01 PostgreSQL local en Docker con el esquema y las migraciones, SSL configurable | CP-SYS-02 | Jest / Docker | `tests/config/db.ssl.test.js`, `docker-compose.yml` | Existe |
| RNF-SEG-05 Re-escaneo con 0 High y 0 Medium | sección 6 del plan | ZAP | `pruebas/zap/gimnasio-zap.yaml` (reportes `zap-antes` y `zap-despues`, fuera de git), `docs/resultados-seguridad-zap.md` | Existe (F6): 0 alertas altas o medias reales (1 alta de confianza baja = falso positivo justificado); 500 por carácter NUL (22021) corregido con TDD → 400 |
| RNF-SEG-06 Contrato OpenAPI completo (API9 inventario) | 25 operaciones reales | ZAP | `pruebas/zap/openapi.json` (validado contra las rutas de Express: 25 de 25) | Existe (F6) |
| RNF-COMP-01 La interfaz funciona en Chromium y Firefox | FE-01 a FE-04 y regresión | Playwright | `e2e/playwright.config.ts` (proyectos `chromium` y `firefox`) | Existe (F5): 50 pruebas por navegador, 0 fallos y 0 flaky en dos corridas seguidas |
| RNF-REG-01 Los 8 defectos del parcial 1 no reaparecen | D1 a D8 (`correccion-parcial-1.md`) | Playwright | `06-regresion.spec.ts` | Existe (F5) |
| RNF-DAT-01 Las pruebas E2E no dejan datos en la base | todas las E2E | Playwright | `helpers/fixtures.ts`, `limpieza.teardown.ts` (cuenta = 0 al terminar) | Existe (F5) |

## 3. Cobertura por endpoint

| Endpoint | Requisito | Válido | Erróneo | Back | Front (UF) | E2E | JMeter | ZAP |
|---|---|---|---|---|---|---|---|---|
| E01 `GET /health` | RF-SYS-01 | CP-SYS-01 | CP-SYS-04 | Existe | — | — | Existe (F6) | Existe (F6) |
| E02 `GET /health/db` | RF-SYS-01 | CP-SYS-02 | CP-SYS-03 | Existe | — | — | Existe (F6) | Existe (F6) |
| E03 `POST /api/auth/login` | RF-AUTH-01 | CP-AUTH-01 | CP-AUTH-02 a 04, 09 | Existe | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E04 `GET /api/clientes` | RF-CLI-04 | CP-CLI-01 | CP-AUTH-05 | Existe | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E05 `GET /api/clientes/:id` | RF-CLI-04 | CP-CLI-02 | CP-CLI-03, 04 | Existe | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E06 `POST /api/clientes` | RF-CLI-01, 02 | CP-CLI-05, 10 | CP-CLI-06 a 15 | Existe (08-10 desde F7) | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E07 `PUT /api/clientes/:id` | RF-CLI-03 | CP-CLI-16 | CP-CLI-17, 18 | Existe | Existe (F3) | Existe (F5) | — | Existe (F6) |
| E08 `DELETE /api/clientes/:id` | RF-CLI-05 | CP-CLI-19 | CP-CLI-20, 21 | Existe | Existe (F3) | Existe (F5) | — | Existe (F6) |
| E09 `POST /api/membresias` | RF-MEM-01 | CP-MEM-01 | CP-MEM-02 a 07 | Existe (03 a 06 desde F7) | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E10 `GET /api/membresias` | RF-MEM-02 | CP-MEM-08 | CP-AUTH-05 | Existe | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E11 `GET /api/membresias/:id` | RF-MEM-02 | CP-MEM-09 | CP-MEM-10 | Existe | Existe (F3) | Existe (F5) | Existe (F6) | Existe (F6) |
| E12 `PUT /api/membresias/:id` | RF-MEM-03 | CP-MEM-11 | CP-MEM-12 | Existe | Existe (F3) | Existe (F5) | — | Existe (F6) |
| E13 `DELETE /api/membresias/:id` | RF-MEM-04 | CP-MEM-13 | CP-MEM-14 | Existe | Existe (F3) | Existe (F5) | — | Existe (F6) |
| E14 `POST /api/pagos` | RF-PAG-01, 02 | CP-PAG-01 | CP-PAG-04 a 07 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E15 `GET /api/pagos` | RF-PAG-04 | CP-PAG-08 | CP-PAG-08 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E16 `GET /api/pagos/vigencia/:idCliente` | RF-PAG-05 | CP-PAG-10 | CP-PAG-11 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E17 `GET /api/pagos/:id` | RF-PAG-04 | CP-PAG-09 | CP-PAG-09 | Existe | — | — | — | Existe (F6) |
| E18 `PATCH /api/pagos/:id/estado` | RF-PAG-03 | CP-PAG-12 | CP-PAG-13, 14 | Existe | Existe (F4) | Existe (F5) | — | Existe (F6) |
| E19 `POST /api/accesos/entrada` | RF-ACC-01, 05 | CP-ACC-01, 15 | CP-ACC-04 a 08, 13 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E20 `POST /api/accesos/salida` | RF-ACC-02 | CP-ACC-02 | CP-ACC-09, 10 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E21 `GET /api/accesos/dentro` | RF-ACC-03 | CP-ACC-11 | CP-AUTH-05 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E22 `GET /api/accesos` | RF-ACC-04 | CP-ACC-12 | CP-ACC-12 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E23 `GET /api/reportes/vencimientos/por-vencer` | RF-REP-01 | CP-REP-01 | CP-REP-02 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E24 `GET /api/reportes/vencimientos/morosos` | RF-REP-02 | CP-REP-03 | CP-REP-04 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E25 `GET /api/reportes/asistencia` | RF-REP-03, 04 | CP-REP-05, 09 | CP-REP-06 | Existe | Existe (F4) | Existe (F5) | Existe (F6) | Existe (F6) |
| E26 ruta inexistente | RF-SYS-02 | — | CP-SYS-04 | Existe | — | — | Existe (F6) | Existe (F6) |

`—` significa que ese nivel no aplica o no aporta para ese endpoint (por ejemplo, `GET /api/pagos/:id` no tiene pantalla propia).
