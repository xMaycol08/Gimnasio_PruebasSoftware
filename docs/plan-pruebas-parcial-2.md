# Plan de pruebas: segundo parcial

Sistema de Gestión de Gimnasio / Control de Membresías. Rama `feat/parcial-2`. Fecha de elaboración: 2026-12-12. Actualizado al cerrar la fase 7 (F7: bug de hora con una sola «fecha de negocio» en `APP_TZ`, casos pendientes del back, SonarQube con back y front, CI con jobs back, front y e2e; Jest 537 pruebas, Vitest 455). Antes: fase 5 (F2: auth JWT, seguridad y Docker; F3: front base con clientes y membresías; F4: front de pagos, accesos y reportes con Vitest, 444 pruebas y 100 % de cobertura, y `ng lint`; F5: E2E con Playwright, 50 pruebas en Chromium y 50 en Firefox). Las fases se numeran como en la hoja de ruta de la sección 7 (F0 a F8).

Documentos relacionados:
- [`matriz-trazabilidad.md`](matriz-trazabilidad.md): requisito → caso → herramienta → archivo → estado.
- [`estrategia-tdd-front.md`](estrategia-tdd-front.md): ciclo TDD, patrón AAA y convenciones del front.

> Este documento sale de leer el código real (`src/`, `database/`, `tests/`, `docs/postman/`) en el commit `aec54f8`. Todo lo marcado como **Existe** se comprobó en `tests/`. Lo marcado como **Pendiente (Fn)** se construye en la fase *n* de la hoja de ruta (sección 7).

---

## 1. Alcance, objetivos y criterios de aceptación

### 1.1 Alcance

| Dentro del alcance | Fuera del alcance |
|---|---|
| API REST actual (Express 4, `src/modules/*`): clientes, membresías, pagos, accesos, reportes y salud | Una base remota (como el Supabase del primer parcial) como objetivo de JMeter o ZAP: nunca se ataca |
| Nuevo módulo **auth** con login JWT para un usuario administrador | Registro público de usuarios, roles múltiples, recuperación de contraseña |
| Nuevo **front-end Angular 22** conectado a la API (login, CRUD y operaciones de cada módulo, reportes) | App móvil |
| Pruebas unitarias e integración del back (Jest + Supertest + pg-mem) | Pruebas de usabilidad con usuarios reales |
| Pruebas unitarias del front (Vitest, TDD, patrón AAA) | Pruebas de compatibilidad fuera de Chromium y Firefox |
| E2E de principio a fin con Playwright (Chromium y Firefox) | Despliegue en la nube del front |
| Estrés con JMeter 5.6.3 y seguridad con OWASP ZAP 2.17.0, contra PostgreSQL local en Docker | |

### 1.2 Objetivos
1. Front y back conectados: cada pantalla consume la API real con JWT.
2. Probar **casos correctos**, **casos erróneos** y **flujos completos** de principio a fin.
3. Medir el comportamiento bajo carga, estrés y pico, y encontrar el punto de quiebre.
4. Detectar y corregir vulnerabilidades (OWASP Top 10:2025 y API Security Top 10:2023) y volver a escanear.
5. Mantener la cobertura del back y llevar la del front al 90 %.

### 1.3 Criterios de aceptación (salida del parcial)

| # | Criterio | Cómo se verifica |
|---|---|---|
| CA-1 | Cobertura del **back ≥ 90 %** en statements, branches, functions y lines | `npm run test:cov` (umbral ya configurado en `jest.config.js`) |
| CA-2 | Cobertura del **front ≥ 90 %** en las cuatro métricas | `ng test --coverage --watch=false` con umbrales en la configuración del builder de pruebas |
| CA-3 | **0 pruebas fallidas** en Jest, Vitest y Playwright (Chromium y Firefox) | Salida de los tres comandos y reporte HTML de Playwright |
| CA-4 | **Quality gate de SonarQube en OK** (sin bugs ni vulnerabilidades nuevas, hotspots revisados, duplicación < 3 %) | Panel de SonarQube tras `sonar-scanner` con back y front |
| CA-5 | `npm run lint` del back y `ng lint` del front sin errores | CI |
| CA-6 | JMeter: perfil de **carga** con error = 0 % y p95 dentro del umbral de la sección 5.5 | Reporte HTML de JMeter (`-e -o`) |
| CA-7 | ZAP: **0 alertas High y 0 Medium** en el re-escaneo; Low justificadas | Reporte HTML de ZAP antes y después |
| CA-8 | Cada endpoint del inventario tiene al menos un caso válido, uno erróneo y fila en la matriz | Sección 9 de este documento |

---

## 2. Inventario real de endpoints

Fuente: `src/app.js`, `src/modules/*/index.js` (basePath) y `*.router.js`. Los módulos se registran solos con `src/cargarModulos.js`. Los errores salen de `src/shared/errores.js` y `src/shared/manejadorErrores.js`:

| Código | Clase | Cuándo |
|---|---|---|
| 400 | `ErrorValidacion` | Formato, campos obligatorios, rangos. También JSON mal formado y violaciones `23514` (CHECK) y `22001` (longitud) de PostgreSQL |
| 404 | `ErrorNoEncontrado` / `noEncontrado` | Recurso o ruta inexistente |
| 409 | `ErrorConflicto` | Duplicados (`23505`), FK al borrar (`23503`), entrada abierta |
| 422 | `ErrorReglaNegocio` | Regla de negocio: monto ≠ precio, membresía vencida, transición de estado, salida < entrada |
| 500 | cualquier otro | Mensaje genérico `Error interno del servidor` (no filtra la pila) |

Desde la **fase 2** (implementado antes de lo previsto) todos los `/api/*` excepto `POST /api/auth/login` responden **401** sin un JWT válido; `/health` y `/health/db` siguen públicos (se agrega como caso erróneo común, `CP-AUTH-05` a `CP-AUTH-08`).

| # | Método | Ruta | Entrada y validaciones | Éxito | Errores posibles | Tabla |
|---|---|---|---|---|---|---|
| E01 | GET | `/health` | — | 200 `{estado:'ok', fecha}` | 404 si otro método | — |
| E02 | GET | `/health/db` | — | 200 `{estado:'ok', baseDeDatos:'conectada'}` | 500 si la base no responde | — (`SELECT 1`) |
| E03 | POST | `/api/auth/login` **(nuevo, fase 2)** | `{email, password}` obligatorios; email válido ≤ 120 (trim y minúsculas); password 8-72 caracteres | 200 `{token, expiresIn: 3600}` (JWT HS256 de 1 h) | 400 datos inválidos, 401 `Credenciales inválidas` (mismo mensaje si el usuario no existe), 429 demasiados intentos fallidos | `usuario` (migración 002) |
| E04 | GET | `/api/clientes` | — | 200 lista ordenada por id | 401 sin token | `cliente` |
| E05 | GET | `/api/clientes/:id` | id `^[1-9]\d*$` y entero seguro | 200 cliente | 400 id inválido, 404 no existe | `cliente` |
| E06 | POST | `/api/clientes` | nombre 1-100 (trim); cédula ecuatoriana de 10 dígitos (provincia 01-24 o 30, tercer dígito < 6, dígito verificador módulo 10); teléfono opcional 7-15 dígitos; email obligatorio ≤ 120, se pasa a minúsculas | 201 cliente | 400 validación, 409 cédula repetida, 409 email repetido (sin distinguir mayúsculas) | `cliente` (INSERT) |
| E07 | PUT | `/api/clientes/:id` | id + mismas reglas que E06 | 200 cliente | 400, 404, 409 cédula o email de otro cliente | `cliente` (UPDATE) |
| E08 | DELETE | `/api/clientes/:id` | id | 204 | 400, 404, 409 si tiene pagos o accesos (FK `23503`) | `cliente` (DELETE) |
| E09 | POST | `/api/membresias` | nombre string 1-30 (trim y minúsculas); precio number > 0 y < 1 000 000; `duracion_dias` entero > 0 | 201 membresía | 400 validación, 409 nombre repetido (`23505`) | `membresia` (INSERT) |
| E10 | GET | `/api/membresias` | — | 200 lista | 401 sin token | `membresia` |
| E11 | GET | `/api/membresias/:id` | id entero > 0 (`validarId` del router) | 200 membresía | 400, 404 | `membresia` |
| E12 | PUT | `/api/membresias/:id` | id + reglas de E09 | 200 membresía | 400, 404, 409 nombre repetido | `membresia` (UPDATE) |
| E13 | DELETE | `/api/membresias/:id` | id | 204 | 400, 404, 409 si tiene pagos (`23503`) | `membresia` (DELETE) |
| E14 | POST | `/api/pagos` | `id_cliente` e `id_membresia` enteros > 0; `fecha_pago` `YYYY-MM-DD` real; monto number > 0, < 1 000 000, máx. 2 decimales; estado opcional `PAGADO`/`PENDIENTE`/`ANULADO` (por defecto `PAGADO`) | 201 pago con `fecha_vencimiento` calculada (renovación anticipada si sigue vigente) | 400, 404 cliente o membresía inexistente, 422 monto ≠ precio, 409 pago duplicado (mismo cliente, membresía y fecha, no anulado) | `pago` (INSERT); lee `cliente`, `membresia` |
| E15 | GET | `/api/pagos?id_cliente=` | `id_cliente` opcional, entero > 0 | 200 lista (fecha desc) | 400 | `pago` |
| E16 | GET | `/api/pagos/vigencia/:idCliente?fecha=` | idCliente entero > 0; fecha opcional `YYYY-MM-DD` (por defecto hoy) | 200 `{vigente, fecha_vencimiento}` | 400, 404 cliente inexistente | `pago`, `cliente` |
| E17 | GET | `/api/pagos/:id` | id entero > 0 | 200 pago | 400, 404 | `pago` |
| E18 | PATCH | `/api/pagos/:id/estado` | `{estado}` en el enum; transiciones `PENDIENTE→PAGADO|ANULADO`, `PAGADO→ANULADO`, `ANULADO→∅` | 200 pago | 400 estado inválido o sin cuerpo, 404, 422 transición no permitida | `pago` (UPDATE) |
| E19 | POST | `/api/accesos/entrada` | `id_cliente` entero > 0; `fecha_hora` opcional ISO 8601 (por defecto ahora) | 201 acceso | 400, 404 cliente, 422 membresía vencida o inexistente, 409 ya tiene una entrada abierta | `acceso` (INSERT); lee `cliente`, `pago` |
| E20 | POST | `/api/accesos/salida` | igual que E19 | 200 acceso con `permanencia_minutos` | 400, 404, 409 sin entrada abierta, 422 salida anterior a la entrada | `acceso` (UPDATE) |
| E21 | GET | `/api/accesos/dentro` | — | 200 clientes con entrada abierta | 401 sin token | `acceso` + `cliente` |
| E22 | GET | `/api/accesos?id_cliente=` | `id_cliente` opcional, entero > 0 | 200 lista con `permanencia_minutos` en los cerrados | 400 | `acceso` |
| E23 | GET | `/api/reportes/vencimientos/por-vencer?dias=&fecha=` | dias entero 1-365 (por defecto 7); fecha opcional `YYYY-MM-DD` | 200 `{fecha, dias, total, clientes}` | 400 | `pago` + `cliente` |
| E24 | GET | `/api/reportes/vencimientos/morosos?fecha=` | fecha opcional | 200 `{fecha, total, clientes}` con `motivo` | 400 | `pago` + `cliente` |
| E25 | GET | `/api/reportes/asistencia?desde=&hasta=` | fechas `YYYY-MM-DD`; por defecto últimos 30 días; desde ≤ hasta; rango ≤ 366 días | 200 `{desde, hasta, total_visitas, clientes}` | 400 | `acceso` + `cliente` |
| E26 | * | cualquier ruta no registrada | — | — | 404 JSON `Ruta no encontrada` | — |

Comportamientos transversales: JSON mal formado → 400 (`entity.parse.failed`); los `Date` se guardan en UTC (`src/config/db.js`).

---

## 3. Casos de prueba por módulo

**Convenciones**
- Tipo: **VÁLIDO** (camino feliz), **ERRÓNEO** (entrada inválida o regla violada), **FLUJO** (varios pasos encadenados).
- Nivel: **UB** unitaria back (Jest con stubs), **IB** integración back (Supertest + router, o API completa con pg-mem), **UF** unitaria front (Vitest), **E2E** Playwright, **JM** JMeter, **ZAP**.
- Estado: **Existe** (archivo en `tests/`) o **Pendiente** (fase en que se hará). Un caso puede existir en back y faltar en front: se indican ambos. «E2E existe (F5)» indica el archivo de `e2e/tests/` (Playwright, Chromium y Firefox).
- Datos de ejemplo: cédula válida `1710034065`; cédula con verificador malo `1710034064`; membresía `{"nombre":"Mensual","precio":30,"duracion_dias":30}`.

### 3.1 Sistema (CP-SYS)

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-SYS-01 | Salud de la API | VÁLIDO | `GET /health` | 200 `estado: ok` | IB, JM (smoke) | Existe `tests/app.test.js` · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` |
| CP-SYS-02 | Salud de la base | VÁLIDO | `GET /health/db` | 200 `baseDeDatos: conectada` | IB | Existe `tests/app.test.js` |
| CP-SYS-03 | Base caída | ERRÓNEO | `GET /health/db` con la base sin responder | 500 genérico, sin pila | IB | Existe `tests/app.test.js` |
| CP-SYS-04 | Ruta inexistente | ERRÓNEO | `GET /api/no-existe` | 404 JSON | IB, ZAP | Existe `tests/app.test.js` · ZAP existe (F6) `pruebas/zap/gimnasio-zap.yaml` (spider) · JM existe (F6) (grupo de errores) |
| CP-SYS-05 | JSON mal formado | ERRÓNEO | `POST /api/clientes` con `{nombre:` | 400 `no es un JSON válido` | IB, ZAP | Existe `tests/app.test.js` |
| CP-SYS-06 | Cabeceras de seguridad presentes | VÁLIDO | Cualquier respuesta | `X-Content-Type-Options: nosniff`, CSP con `frame-ancestors 'none'`, sin `X-Powered-By` | IB, ZAP | Existe `tests/seguridad/cabeceras.test.js` · ZAP existe (F6) `pruebas/zap/gimnasio-zap.yaml` (pasivo: sin alertas de cabeceras) |
| CP-SYS-07 | CORS restringido | ERRÓNEO | `Origin: http://evil.example` | Sin `Access-Control-Allow-Origin` | IB, ZAP | Existe `tests/seguridad/cors.test.js` · ZAP existe (F6) `pruebas/zap/gimnasio-zap.yaml` (sin alerta Cross-Domain) |
| CP-SYS-08 | CORS del front permitido | VÁLIDO | `Origin: http://localhost:4200` (preflight `OPTIONS`) | 204 con `Access-Control-Allow-Origin: http://localhost:4200` | IB | Existe `tests/seguridad/cors.test.js` |
| CP-SYS-09 | Cuerpo demasiado grande | ERRÓNEO | `POST /api/clientes` con > 10 kb | 413 JSON genérico | IB, ZAP | Existe `tests/seguridad/limites.test.js` · ZAP existe (F6) `pruebas/zap/gimnasio-zap.yaml` |
| CP-SYS-11 | Zona horaria del negocio configurable | VÁLIDO / ERRÓNEO | `APP_TZ` vacía, `UTC`, `America/Guayaquil` / `Marte/Olympus` | por defecto `America/Guayaquil` / la API no arranca | UB | Existe (F7) `tests/shared/fechaNegocio.test.js`, `tests/config/zonaNegocio.arranque.test.js` |
| CP-SYS-10 | Id fuera del rango de `INTEGER` | ERRÓNEO | `GET /api/clientes/99999999999` (y en membresías, pagos, accesos) | 400 `Un valor numérico está fuera del rango permitido` (antes **500**: `22003` no se traducía) | IB (pg-mem), ZAP, E2E | Existe `tests/seguridad/limites.test.js` (verificado contra Docker: antes 500, ahora 400) · ZAP existe (F6) `pruebas/zap/gimnasio-zap.yaml` · JM existe (F6) (grupo de errores) · E2E existe (F5) `05-flujo-errores.spec.ts` |

### 3.2 Autenticación (CP-AUTH), módulo nuevo

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-AUTH-01 | Login correcto del administrador | VÁLIDO | `POST /api/auth/login` `{email: admin@gimnasio.local, password: ***}` | 200 `{token, expiresIn: 3600}`; el JWT trae `sub`, `rol: admin`, `exp` | UB, IB, JM | Existe `tests/auth/auth.servicio.test.js`, `auth.token.test.js`, `auth.router.test.js`, `tests/integracion/auth.integracion.test.js`, Postman `00-base` · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` (setUp, grupo de login y pico) |
| CP-AUTH-02 | Contraseña incorrecta | ERRÓNEO | correo válido, contraseña mala | 401 `Credenciales inválidas` (mismo mensaje que usuario inexistente) | UB, IB | Existe `tests/auth/auth.servicio.test.js`, `auth.router.test.js`, `tests/integracion/auth.integracion.test.js`, Postman `00-base` |
| CP-AUTH-03 | Usuario inexistente | ERRÓNEO | correo no registrado | 401 con el mismo mensaje y tiempo similar (no permite enumerar usuarios) | UB, IB | Existe `tests/auth/auth.servicio.test.js` (compara un hash de relleno), `tests/integracion/auth.integracion.test.js`, Postman `00-base` |
| CP-AUTH-04 | Datos de login inválidos | ERRÓNEO | sin cuerpo, correo sin `@`, contraseña vacía, tipos no string | 400 | UB, IB | Existe `tests/auth/auth.validaciones.test.js`, `auth.servicio.test.js`, `auth.router.test.js`, Postman `00-base` |
| CP-AUTH-05 | Endpoint protegido sin token | ERRÓNEO | `GET /api/clientes` sin `Authorization` | 401 | IB, ZAP | Existe `tests/auth/auth.middleware.test.js`, `tests/integracion/auth.integracion.test.js`, Postman `00-base` · ZAP existe (F6) `pruebas/zap/gimnasio-zap-sin-token.yaml` (25 operaciones) · JM existe (F6) |
| CP-AUTH-06 | Token con firma inválida o manipulado | ERRÓNEO | `Bearer <token alterado>` o `alg: none` | 401 | UB, IB, ZAP | Existe `tests/auth/auth.token.test.js`, `auth.middleware.test.js`, Postman `00-base` · JM existe (F6) (token inválido → 401) |
| CP-AUTH-07 | Token expirado | ERRÓNEO | JWT con `exp` en el pasado | 401 | UB | Existe `tests/auth/auth.token.test.js`, `auth.middleware.test.js` |
| CP-AUTH-08 | Token válido da acceso | VÁLIDO | `Bearer <token>` | 200 en `GET /api/clientes` | IB | Existe `tests/auth/auth.middleware.test.js`, `tests/integracion/auth.integracion.test.js`, Postman `00-base` |
| CP-AUTH-09 | Límite de intentos de login | ERRÓNEO | 11 logins fallidos en 1 min desde la misma IP (`RATE_LIMIT_LOGIN_MAX=10`, configurable) | 429 en el 11.º con `Retry-After`; con `RATE_LIMIT_ENABLED=false` nunca 429 | IB, ZAP | Existe `tests/seguridad/rate-limit.test.js` · ZAP: no aplica en F6 (el escaneo corre con `RATE_LIMIT_ENABLED=false` para no recibir solo 429) |
| CP-AUTH-10 | La contraseña se guarda con hash | VÁLIDO | Semilla del admin | La columna guarda un hash bcrypt, nunca el texto plano | UB | Existe `tests/auth/auth.semilla.test.js`, `tests/integracion/auth.integracion.test.js` |
| CP-AUTH-11 | Formulario de login: validaciones | ERRÓNEO | correo vacío o mal formado, contraseña vacía | Botón deshabilitado y mensajes bajo cada campo | UF, E2E | Existe (F3) `frontend/src/app/features/auth/login/login.spec.ts` · E2E existe (F5) `01-login.spec.ts` |
| CP-AUTH-12 | Login guarda el token y navega | VÁLIDO | respuesta 200 simulada | `AuthService` guarda el token y navega a `/clientes` | UF | Existe (F3) `core/auth/auth.service.spec.ts`, `features/auth/login/login.spec.ts` |
| CP-AUTH-13 | Login muestra el error del servidor | ERRÓNEO | respuesta 401 simulada | Mensaje `Credenciales inválidas`, sigue en `/login` | UF | Existe (F3) `features/auth/login/login.spec.ts` (también 429) |
| CP-AUTH-14 | Interceptor agrega el Bearer | VÁLIDO | petición a `/api/*` con sesión | Cabecera `Authorization: Bearer <token>`; no la agrega fuera de la API | UF | Existe (F3) `core/auth/auth.interceptor.spec.ts` |
| CP-AUTH-15 | Interceptor ante 401 | ERRÓNEO | respuesta 401 simulada | Cierra la sesión y redirige a `/login` | UF, E2E | Existe (F3) `core/auth/auth.interceptor.spec.ts` · E2E existe (F5) `01-login.spec.ts` |
| CP-AUTH-16 | Guard de rutas | ERRÓNEO / VÁLIDO | ir a `/clientes` sin sesión / con sesión | Redirige a `/login` / deja pasar | UF, E2E | UF existe (F3) `core/auth/auth.guard.spec.ts`, `app.spec.ts` · E2E existe (F5) `01-login.spec.ts` |
| CP-AUTH-17 | Login E2E correcto y logout | FLUJO | credenciales del admin semilla | Entra al panel; al salir vuelve a `/login` y no puede regresar con "atrás" | E2E | E2E existe (F5) `01-login.spec.ts`, `02-flujo-completo.spec.ts` |
| CP-AUTH-18 | Login E2E con credenciales malas | ERRÓNEO | contraseña incorrecta | Mensaje de error visible, sin token en `localStorage`/`sessionStorage` | E2E | E2E existe (F5) `01-login.spec.ts` |

### 3.3 Clientes (CP-CLI)

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-CLI-01 | Listar clientes | VÁLIDO | `GET /api/clientes` | 200 lista | IB, UF, E2E | Existe `tests/cliente/cliente.router.test.js`, `cliente.servicio.test.js` · UF existe (F3) `features/clientes/cliente.service.spec.ts`, `clientes-lista.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts`, `04-flujo-catalogo.spec.ts` |
| CP-CLI-02 | Consultar cliente existente | VÁLIDO | `GET /api/clientes/1` | 200 cliente | IB | Existe `cliente.router.test.js` |
| CP-CLI-03 | Id inválido | ERRÓNEO | `abc`, `0`, `-1`, `1.5` | 400 | IB | Existe `cliente.router.test.js` (`test.each`), `flujo.integracion.test.js` (paso 9) |
| CP-CLI-04 | Cliente inexistente | ERRÓNEO | `GET /api/clientes/9999` | 404 | UB, IB, E2E | Existe `cliente.router.test.js`, `cliente.servicio.test.js` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-CLI-05 | Crear cliente válido | VÁLIDO | `{nombre: "Ana Pérez", cedula: "1710034065", telefono: "0999999999", email: "Ana@Mail.com"}` | 201; email guardado en minúsculas | UB, IB, UF, E2E, JM | Existe `cliente.router.test.js`, `cliente.validaciones.test.js`, `flujo.integracion.test.js` · UF existe (F3) `cliente-form.spec.ts`, `cliente.service.spec.ts` · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` · E2E existe (F5) `02-flujo-completo.spec.ts`, `04-flujo-catalogo.spec.ts` |
| CP-CLI-06 | Cédula con longitud distinta de 10 o con letras | ERRÓNEO | `171003406`, `17100340651`, `17100340AB` | 400 `La cédula debe tener 10 dígitos` | UB, UF, E2E | Existe `cliente.validaciones.test.js` · UF existe (F3) `cedula.validator.spec.ts`, `cliente-form.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` |
| CP-CLI-07 | Dígito verificador incorrecto | ERRÓNEO | `1710034064` | 400 `La cédula no es válida` | UB, UF, E2E | Existe `cliente.validaciones.test.js` · UF existe (F3) `cedula.validator.spec.ts`, `cliente-form.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-CLI-08 | Provincia inválida | ERRÓNEO | `2510034065` (provincia 25), `0010034065`, `2910034065`, `3110034065` | 400 `La provincia de la cédula no es válida` | UB | Existe (F7) `tests/cliente/cliente.validaciones.limites.test.js` |
| CP-CLI-09 | Tercer dígito ≥ 6 | ERRÓNEO | `1760034065`, `1790034065` (límite: `1750034066` sí es válida) | 400 `El tercer dígito...` | UB | Existe (F7) `tests/cliente/cliente.validaciones.limites.test.js` |
| CP-CLI-10 | Provincia 30 (ecuatorianos en el exterior) | VÁLIDO | `3010034068` (y límites `0110034063`, `2410034066`) | aceptada | UB | Existe (F7) `tests/cliente/cliente.validaciones.limites.test.js` |
| CP-CLI-11 | Teléfono fuera de rango | ERRÓNEO | 6 y 16 dígitos | 400 | UB, E2E | Existe `cliente.validaciones.test.js` (valores límite 6/7/15/16) · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-CLI-12 | Email inválido | ERRÓNEO | `sin-arroba`, `a@b`, 121 caracteres | 400 | UB, UF, E2E | Existe (sin arroba, sin dominio) · 121 caracteres: UF existe (F3) `correo.validator.spec.ts`, UB existe (F7) `cliente.validaciones.limites.test.js` (120 sí, 121 no) · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-CLI-13 | Nombre vacío o > 100 | ERRÓNEO | `"   "`, 101 caracteres | 400 | UB, UF, E2E | Existe `cliente.validaciones.test.js` · UF existe (F3) `texto.validator.spec.ts`, `cliente-form.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-CLI-14 | Cédula repetida | ERRÓNEO | crear dos veces `1710034065` | 409 `La cédula ya está registrada` | UB, IB, E2E | Existe `cliente.servicio.test.js`, `cliente.router.test.js`, `flujo.integracion.test.js` (paso 2) · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-CLI-15 | Email repetido con otra capitalización | ERRÓNEO | `ana@mail.com` y luego `ANA@mail.com` | 409 | UB, E2E | Existe `cliente.servicio.test.js`, `cliente.repositorio.test.js` · E2E existe (F5) `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` |
| CP-CLI-16 | Actualizar cliente | VÁLIDO | `PUT /api/clientes/1` con datos válidos | 200 | IB, UF, E2E | Existe `cliente.router.test.js` · UF existe (F3) `cliente-form.spec.ts` · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-CLI-17 | Actualizar a cédula de otro cliente | ERRÓNEO | `PUT` con cédula ajena | 409 | UB | Existe `cliente.servicio.test.js` (duplicado) |
| CP-CLI-18 | Actualizar inexistente | ERRÓNEO | `PUT /api/clientes/9999` | 404 | UB | Existe `cliente.servicio.test.js` |
| CP-CLI-19 | Eliminar cliente sin dependencias | VÁLIDO | `DELETE /api/clientes/1` | 204 | IB, UF, E2E | Existe `cliente.router.test.js` · UF existe (F3) `clientes-lista.spec.ts` · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-CLI-20 | Eliminar cliente con pagos o accesos | ERRÓNEO | `DELETE` de cliente con pago | 409 | UB, IB (pg-mem), E2E | Existe `cliente.servicio.test.js` · IB pg-mem existe (F7) `tests/integracion/integridad.integracion.test.js` (con pagos y solo con accesos) · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-CLI-21 | Eliminar inexistente | ERRÓNEO | `DELETE /api/clientes/9999` | 404 | UB | Existe `cliente.servicio.test.js` |
| CP-CLI-22 | Formulario: validador de cédula del front | ERRÓNEO / VÁLIDO | mismos datos que CP-CLI-06 a 10 | El validador `cedulaEcuatoriana` replica la regla del back | UF | Existe (F3) `frontend/src/app/shared/validadores/cedula.validator.spec.ts` (con cédulas ficticias comprobadas contra el back) |
| CP-CLI-23 | Formulario: muestra el 409 del back | ERRÓNEO | respuesta 409 simulada | Mensaje `La cédula ya está registrada` sin perder lo escrito | UF, E2E | Existe (F3) `features/clientes/cliente-form/cliente-form.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |

### 3.4 Membresías (CP-MEM)

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-MEM-01 | Crear membresía | VÁLIDO | `{nombre:" Mensual ", precio:30, duracion_dias:30}` | 201, nombre `mensual` | UB, IB, UF, E2E, JM | Existe `membresia.router.test.js`, `membresia.validaciones.test.js` · UF existe (F3) `membresia-form.spec.ts` · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` · E2E existe (F5) `02-flujo-completo.spec.ts`, `04-flujo-catalogo.spec.ts`, `06-regresion.spec.ts` |
| CP-MEM-02 | Precio 0 o negativo | ERRÓNEO | `precio: 0`, `-5` | 400 | UB, IB, E2E | Existe `membresia.validaciones.test.js`, `membresia.router.test.js` · E2E existe (F5) `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` |
| CP-MEM-03 | Precio en el límite superior | ERRÓNEO / VÁLIDO | `1000000` / `999999.99` / `0.01` | 400 / aceptado / aceptado | UB | Existe (F7) `tests/membresia/membresia.validaciones.limites.test.js` |
| CP-MEM-04 | Precio como texto | ERRÓNEO | `precio: "30"` | 400 | UB, UF | UF existe (F3) `numero.validator.spec.ts` · UB existe (F7) `membresia.validaciones.limites.test.js` (`"30"`, `null`, `true`) |
| CP-MEM-05 | Duración no entera o ≤ 0 | ERRÓNEO | `1.5`, `0` | 400 | UB, E2E | Existe (decimal) · `0`, `-1` y `"30"` existen (F7) `membresia.validaciones.limites.test.js` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-MEM-06 | Nombre vacío o > 30 | ERRÓNEO | `""`, 31 caracteres | 400 | UB, UF, E2E | Existe (vacío) · 31 caracteres: UF existe (F3) `membresia-form.spec.ts`, UB existe (F7) `membresia.validaciones.limites.test.js` (`""`, 30 sí, 31 no) · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-MEM-07 | Nombre repetido (también con otra capitalización) | ERRÓNEO | `Mensual` y luego `MENSUAL` | 409 | UB, IB (pg-mem), E2E | Existe `membresia.servicio.recuperados.test.js`, `membresia.validaciones.test.js` (minúsculas) · IB existe (F7) `tests/integracion/integridad.integracion.test.js` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-MEM-08 | Listar membresías | VÁLIDO | `GET /api/membresias` | 200 | IB, UF, E2E | Existe `membresia.router.test.js` · UF existe (F3) `membresia.service.spec.ts`, `membresias-lista.spec.ts` · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-MEM-09 | Consultar por id | VÁLIDO | `GET /api/membresias/1` | 200 | IB | Existe `membresia.router.recuperados.test.js` |
| CP-MEM-10 | Id inválido o inexistente | ERRÓNEO | `abc` / `9999` | 400 / 404 | IB, E2E | Existe `membresia.router.test.js` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-MEM-11 | Actualizar | VÁLIDO | `PUT /api/membresias/1` | 200 | UB, IB, UF, E2E | Existe `membresia.router.recuperados.test.js` · UF existe (F3) `membresia-form.spec.ts` · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-MEM-12 | Actualizar inexistente o a nombre repetido | ERRÓNEO | `PUT /9999` / nombre ajeno | 404 / 409 | UB | Existe `membresia.servicio.test.js` |
| CP-MEM-13 | Eliminar sin pagos | VÁLIDO | `DELETE /api/membresias/1` | 204 | IB, E2E | Existe `membresia.router.test.js` · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-MEM-14 | Eliminar con pagos o inexistente | ERRÓNEO | `DELETE` con pago / `9999` | 409 / 404 | UB, IB, E2E | Existe `membresia.router.test.js`, `membresia.servicio.test.js`, IB pg-mem (F7) `integridad.integracion.test.js` · E2E existe (F5) `04-flujo-catalogo.spec.ts` |
| CP-MEM-15 | Pantalla de membresías | VÁLIDO / ERRÓNEO | crear, editar y eliminar desde el front; mostrar 409 | Tabla actualizada; mensaje de error | UF, E2E | UF existe (F3) `membresias-lista.spec.ts`, `membresia-form.spec.ts` · E2E existe (F5) `04-flujo-catalogo.spec.ts`, `05-flujo-errores.spec.ts` |

### 3.5 Pagos (CP-PAG)

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-PAG-01 | Registrar pago | VÁLIDO | `{id_cliente:1, id_membresia:1, fecha_pago:"2026-12-12", monto:30}` | 201, estado `PAGADO`, vencimiento `2027-01-11` | UB, IB, UF, E2E, JM | Existe `pago.servicio.test.js`, `pago.router.test.js`, `flujo.integracion.test.js` (paso 4) · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pago-form.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts` |
| CP-PAG-02 | Pago `PENDIENTE` | VÁLIDO | `estado: "PENDIENTE"` | 201, no da vigencia | UB, UF, E2E | Existe `pago.servicio.test.js` · UF existe (F4) `pago-form.spec.ts` (aviso de pendiente) · E2E existe (F5) `03-flujo-pagos.spec.ts`, `06-regresion.spec.ts` |
| CP-PAG-03 | Renovación anticipada | FLUJO | segundo pago mientras sigue vigente | El nuevo periodo empieza al vencer el actual | UB, E2E, UF | Existe `pago.servicio.test.js` · UF existe (F4) `pago-form.spec.ts` (vencimiento encadenado y aviso), `pagos-lista.spec.ts` (Renovar) · E2E existe (F5) `03-flujo-pagos.spec.ts` |
| CP-PAG-04 | Datos inválidos | ERRÓNEO | sin cuerpo, `fecha_pago: "2026-02-30"`, monto `0`, `10.123`, `"30"`, `1000000`, estado `X` | 400 | UB, IB, UF, E2E | Existe `pago.validaciones.test.js`, `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pago-form.spec.ts`, `shared/validadores/numero.validator.spec.ts`, `fecha.validator.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-PAG-05 | Cliente o membresía inexistente | ERRÓNEO | `id_cliente: 9999` / `id_membresia: 9999` | 404 | UB, IB, UF, E2E | Existe `pago.servicio.test.js`, `pago.router.test.js`, `flujo.integracion.test.js` (paso 5) · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pago-form.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-PAG-06 | Monto distinto del precio | ERRÓNEO | `monto: 25` con precio 30 | 422 | UB, IB, E2E, UF | Existe `pago.servicio.test.js`, `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pago-form.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-PAG-07 | Pago duplicado | ERRÓNEO | mismo cliente, membresía y fecha | 409 (un pago `ANULADO` no cuenta) | UB, IB, E2E, UF | Existe `pago.servicio.test.js`, `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pago-form.spec.ts` · E2E existe (F5) `03-flujo-pagos.spec.ts` |
| CP-PAG-08 | Listar pagos (todos o por cliente) | VÁLIDO / ERRÓNEO | `?id_cliente=1` / `?id_cliente=abc` | 200 / 400 | IB, UF | Existe `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pagos-lista.spec.ts` |
| CP-PAG-09 | Consultar pago | VÁLIDO / ERRÓNEO | `/1` / `/9999` / `/abc` | 200 / 404 / 400 | UB, IB | Existe `pago.router.test.js`, `pago.servicio.test.js` |
| CP-PAG-10 | Vigencia en los límites | VÁLIDO | día del pago, día del vencimiento, día siguiente | `true`, `true`, `false` | UB, IB, UF, E2E | Existe `pago.vigencia.test.js`, `pago.vigencia.limites.test.js`, `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `estado-pago.spec.ts` (día del vencimiento) · E2E existe (F5) `06-regresion.spec.ts` |
| CP-PAG-11 | Vigencia con fecha inválida o cliente inexistente | ERRÓNEO | `?fecha=2026-13-01` / cliente 9999 | 400 / 404 | IB, UF | Existe `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts` |
| CP-PAG-12 | Transiciones permitidas | VÁLIDO | `PENDIENTE→PAGADO`, `PAGADO→ANULADO` | 200 | UB, IB, UF, E2E | Existe `pago.servicio.test.js`, `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pagos-lista.spec.ts`, `estado-pago.spec.ts` · E2E existe (F5) `03-flujo-pagos.spec.ts`, `06-regresion.spec.ts` |
| CP-PAG-13 | Transición prohibida | ERRÓNEO | `ANULADO→PAGADO` | 422 | UB, IB, E2E, UF | Existe `pago.servicio.test.js`, `pago.router.test.js`, `flujo.integracion.test.js` (paso 10) · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pagos-lista.spec.ts`, `estado-pago.spec.ts` · E2E existe (F5) `03-flujo-pagos.spec.ts` |
| CP-PAG-14 | Estado inválido, sin cuerpo o pago inexistente | ERRÓNEO | `{estado:"X"}`, `{}`, `/9999` | 400 / 400 / 404 | IB, UF | Existe `pago.router.test.js` · UF existe (F4) `features/pagos/pago.service.spec.ts`, `pagos-lista.spec.ts` |
| CP-PAG-15 | Formulario de pago: autocompleta el monto | VÁLIDO | elegir membresía en el combo | El monto toma el precio de la membresía; se muestra el vencimiento devuelto | UF, E2E | UF existe (F4) `pago-form.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts` |

### 3.6 Accesos (CP-ACC)

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-ACC-01 | Entrada con membresía vigente | VÁLIDO | `{id_cliente:1}` | 201 acceso abierto | UB, IB, UF, E2E, JM | Existe `acceso.servicio.test.js`, `acceso.router.test.js`, `flujo.integracion.test.js` (paso 7) · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts`, `03-flujo-pagos.spec.ts` |
| CP-ACC-02 | Salida con permanencia | VÁLIDO | `{id_cliente:1}` tras la entrada | 200 con `permanencia_minutos` | UB, IB, E2E, JM, UF | Existe (mismos archivos) · JM existe (F6) `pruebas/jmeter/gimnasio.jmx` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts`, `06-regresion.spec.ts` |
| CP-ACC-03 | Permanencia: valores límite | VÁLIDO | 0, 59, 60, 61 min, cruce de medianoche, 45 min 59 s | 0, 59, 60, 61, 45, 45 | UB | Existe `acceso.permanencia.test.js` |
| CP-ACC-04 | `id_cliente` faltante o inválido | ERRÓNEO | `{}`, `{id_cliente:"abc"}`, `-1` | 400 | UB, IB, UF | Existe `acceso.validaciones.test.js`, `acceso.router.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` |
| CP-ACC-05 | `fecha_hora` inválida | ERRÓNEO | `"ayer"`, `123` | 400 | UB | Existe `acceso.validaciones.test.js` |
| CP-ACC-06 | Cliente inexistente | ERRÓNEO | `id_cliente: 9999` en entrada y salida | 404 | UB, IB, UF, E2E | Existe `acceso.servicio.test.js`, `acceso.router.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-ACC-07 | Membresía vencida o sin pago | ERRÓNEO | cliente sin pago / con pago vencido | 422 `Membresía vencida o inexistente` | UB, IB, E2E, UF | Existe `acceso.servicio.test.js`, `acceso.router.test.js`, `flujo.integracion.test.js` (paso 3) · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `03-flujo-pagos.spec.ts`, `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` |
| CP-ACC-08 | Doble entrada | ERRÓNEO | dos `POST /entrada` seguidos | 409 | UB, IB, E2E, UF | Existe `acceso.servicio.test.js`, `acceso.router.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts`, `06-regresion.spec.ts` |
| CP-ACC-09 | Salida sin entrada abierta | ERRÓNEO | `POST /salida` sin entrada / segunda salida | 409 | UB, IB, UF, E2E | Existe `acceso.servicio.test.js`, `acceso.router.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-ACC-10 | Salida anterior a la entrada | ERRÓNEO | `fecha_hora` de salida < entrada | 422 | UB, IB, UF | Existe `acceso.servicio.test.js`, `acceso.router.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts` |
| CP-ACC-11 | Clientes dentro | VÁLIDO | `GET /api/accesos/dentro` | 200 con los de entrada abierta | UB, IB, UF, E2E | Existe `acceso.servicio.test.js`, `acceso.router.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts`, `06-regresion.spec.ts` |
| CP-ACC-12 | Historial con y sin filtro | VÁLIDO / ERRÓNEO | `?id_cliente=1` / `?id_cliente=abc` | 200 / 400 | UB, IB, UF, E2E | Existe `acceso.router.test.js`, `acceso.servicio.test.js` · UF existe (F4) `features/accesos/acceso.service.spec.ts`, `control-acceso.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts` |
| CP-ACC-13 | Dos entradas simultáneas (carrera) | ERRÓNEO | 2 `POST /entrada` concurrentes del mismo cliente | Solo una 201; la otra 409 (requiere el índice único parcial de `database/migraciones/001-integridad.sql`) | JM, UB | Existe (F6): JM existe (F6) `pruebas/jmeter/gimnasio.jmx` (20 hilos + *Synchronizing Timer*) y `tests/acceso/acceso.servicio.test.js`. Con la migración aplicada en Docker, la primera corrida dio **3 × 500** (`23505` sin traducir); corregido con TDD → 1 × 201 + 19 × 409 |
| CP-ACC-15 | Entrada el día del vencimiento por la noche (fecha de negocio) | VÁLIDO / ERRÓNEO | pago que vence el 11 dic; entrada a las 18:59, 19:00 y 23:59 del 11 (hora de Ecuador) / 00:00 del 12 | 201, 201, 201 / 422 (antes 422 desde las 19:00) | UB, IB (pg-mem) | Existe (F7) `tests/acceso/acceso.zonaHoraria.test.js`, `tests/integracion/zonaHoraria.integracion.test.js` (relojes simulados, `TZ=UTC` y `TZ=America/Guayaquil`) |
| CP-ACC-14 | Pantalla de control de acceso | VÁLIDO / ERRÓNEO | buscar cliente → Entrada / Salida; mostrar 422 y 409 | Mensajes claros y lista "dentro" actualizada | UF, E2E | UF existe (F4) `control-acceso.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts`, `03-flujo-pagos.spec.ts`, `05-flujo-errores.spec.ts` |

### 3.7 Reportes (CP-REP)

| ID | Descripción | Tipo | Entrada | Resultado esperado | Nivel | Estado |
|---|---|---|---|---|---|---|
| CP-REP-01 | Por vencer con valores por defecto | VÁLIDO | `GET /por-vencer` | 200, `dias: 7`, ordenado por vencimiento | UB, IB, UF, E2E | Existe `reporte.vencimientos.servicio.test.js`, `reporte.vencimientos.router.test.js` · UF existe (F4) `features/reportes/reporte.service.spec.ts`, `reporte-vencimientos.spec.ts` · E2E existe (F5) `06-regresion.spec.ts` |
| CP-REP-02 | Por vencer con `dias` inválido | ERRÓNEO | `0`, `366`, `abc`, `1.5` | 400 | UB, IB, UF, E2E | Existe (mismos archivos) · UF existe (F4) `features/reportes/reporte.service.spec.ts`, `reporte-vencimientos.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-REP-03 | Morosos con motivo | VÁLIDO | `GET /morosos?fecha=...` | 200, `MEMBRESIA_VENCIDA` o `PAGO_PENDIENTE`; quien pagó por adelantado no aparece | UB, IB, UF, E2E | Existe (mismos archivos) · UF existe (F4) `features/reportes/reporte.service.spec.ts`, `reporte-vencimientos.spec.ts` · E2E existe (F5) `06-regresion.spec.ts` |
| CP-REP-04 | Morosos con fecha inválida | ERRÓNEO | `?fecha=2026-02-30` | 400 | UB, IB, UF | Existe · UF existe (F4) `features/reportes/reporte.service.spec.ts`, `reporte-vencimientos.spec.ts` |
| CP-REP-05 | Asistencia por defecto (30 días) | VÁLIDO | `GET /api/reportes/asistencia` | 200 | UB, IB, UF | Existe `reporte.asistencia.servicio.test.js`, `reporte.asistencia.router.test.js` · UF existe (F4) `features/reportes/reporte.service.spec.ts`, `reporte-asistencia.spec.ts` |
| CP-REP-06 | Asistencia con rango inválido | ERRÓNEO | formato malo, `desde > hasta`, más de 366 días | 400 | UB, IB, UF, E2E | Existe (mismos archivos) · UF existe (F4) `features/reportes/reporte.service.spec.ts`, `reporte-asistencia.spec.ts`, `shared/validadores/fecha.validator.spec.ts` · E2E existe (F5) `05-flujo-errores.spec.ts` |
| CP-REP-07 | Reportes reflejan datos reales | FLUJO | tras pago y accesos | El cliente aparece en por-vencer y en asistencia | IB, E2E | Existe `flujo.integracion.test.js` (paso 8) · E2E existe (F5) `02-flujo-completo.spec.ts` |
| CP-REP-09 | Asistencia de visitas nocturnas (fecha de negocio) | VÁLIDO | visitas a las 18:59, 19:00 y 23:59 del 11 dic y a las 21:00 del 10 (hora de Ecuador); `desde = hasta = 2026-12-11`; sin parámetros a las 19:00 | 3 visitas (antes 2); el rango por defecto termina el 11 | UB, IB (pg-mem) | Existe (F7) `tests/reporte-asistencia/reporte.asistencia.zonaHoraria.test.js`, `tests/integracion/zonaHoraria.integracion.test.js` |
| CP-REP-08 | Pantalla de reportes | VÁLIDO / ERRÓNEO | filtros de fechas; rango inválido | Tabla con datos / mensaje de validación sin llamar a la API | UF, E2E | UF existe (F4) `features/reportes/reportes.spec.ts`, `reporte-vencimientos.spec.ts`, `reporte-asistencia.spec.ts` · E2E existe (F5) `02-flujo-completo.spec.ts`, `05-flujo-errores.spec.ts` |

---

## 4. Flujos E2E de principio a fin (Playwright, Chromium y Firefox)

Precondiciones comunes: PostgreSQL de Docker con `schema.sql` + migraciones, usuario administrador semilla, back en `http://localhost:3000` (con `RATE_LIMIT_ENABLED=false`) y front en `http://localhost:4200`; `e2e/playwright.config.ts` levanta o reutiliza todo con `webServer`. Cada prueba genera datos únicos (cédula válida calculada con el mismo algoritmo del validador, correo `e2e.<nombre>.<marca>@ejemplo.com` y membresía `e2e <tipo> <marca>`, con los nombres del equipo) y los **borra al terminar** (pagos y accesos por SQL, porque la API no los elimina; clientes y membresías por la API). Un proyecto final de Playwright comprueba que la base queda con 0 registros E2E.

**Estado (F5): hecho.** 50 pruebas por navegador (Chromium y Firefox), dos corridas seguidas en verde. Paso a paso en `guia-replica.md`, fase 5.

### FE-01: Alta completa y uso del gimnasio (camino feliz)
`e2e/tests/02-flujo-completo.spec.ts`
1. Login como administrador → ve el panel (CP-AUTH-17).
2. Membresías → crear `Mensual E2E <ts>`, precio 30, 30 días → aparece en la tabla (CP-MEM-01).
3. Clientes → crear cliente con cédula válida → aparece en la tabla (CP-CLI-05).
4. Pagos → registrar pago de hoy con esa membresía → muestra vencimiento = hoy + 30 (CP-PAG-01).
5. Accesos → registrar entrada → el cliente aparece en "Dentro" (CP-ACC-01, CP-ACC-11).
6. Accesos → registrar salida → muestra la permanencia en minutos y desaparece de "Dentro" (CP-ACC-02).
7. Reportes → asistencia de hoy: 1 visita; por vencer a 30 días: aparece el cliente (CP-REP-07).
8. Cerrar sesión → vuelve a `/login`.

### FE-02: Renovación y anulación
`e2e/tests/03-flujo-pagos.spec.ts`
1. Login → crear membresía y cliente.
2. Registrar un pago `PENDIENTE` → intentar entrada → 422 visible (un pendiente no da vigencia).
3. Cambiar el pago a `PAGADO` → entrada permitida → salida.
4. Registrar otro pago con otra fecha mientras sigue vigente → el vencimiento se encadena (CP-PAG-03).
5. Anular un pago → intentar pasarlo a `PAGADO` → 422 (CP-PAG-13).

### FE-03: Administración de catálogo
`e2e/tests/04-flujo-catalogo.spec.ts`
1. Login → crear, editar y eliminar una membresía sin pagos (CP-MEM-01, 11, 13).
2. Crear, editar y eliminar un cliente sin pagos (CP-CLI-05, 16, 19).
3. Intentar eliminar un cliente o una membresía con pagos → mensaje 409 (CP-CLI-20, CP-MEM-14).

### FE-04: Flujo con errores (casos negativos de principio a fin)
`e2e/tests/05-flujo-errores.spec.ts` (datos, duplicados, reglas de negocio, ids inexistentes y reportes) y `e2e/tests/01-login.spec.ts` (credenciales malas, ruta protegida, token manipulado y sesión vencida)
1. **Credenciales malas**: contraseña incorrecta → mensaje y no entra (CP-AUTH-18). Ruta protegida sin sesión → redirige a `/login` (CP-AUTH-16).
2. **Datos inválidos**: cliente con cédula `1710034064`, email sin `@` y nombre vacío → errores bajo cada campo y botón deshabilitado (CP-CLI-07, 12, 13). Membresía con precio 0 → error (CP-MEM-02).
3. **Duplicados**: crear el mismo cliente dos veces → 409 visible (CP-CLI-14); misma membresía → 409 (CP-MEM-07); mismo pago → 409 (CP-PAG-07).
4. **Pago vencido**: cliente con pago de hace 60 días (membresía de 30) → entrada rechazada con `Membresía vencida o inexistente` (CP-ACC-07). Monto distinto del precio → 422 (CP-PAG-06).
5. **Doble entrada**: registrar entrada dos veces → la segunda muestra 409 (CP-ACC-08); salida sin entrada → 409 (CP-ACC-09).
6. **Sesión expirada**: borrar o alterar el token en el almacenamiento y recargar → vuelve a `/login` (CP-AUTH-15).

El paso 4 «pago duplicado» (CP-PAG-07) quedó en `03-flujo-pagos.spec.ts` (renovar con la misma fecha) y el paso 3 de FE-03 (borrar con registros relacionados, CP-CLI-20 y CP-MEM-14) en `04-flujo-catalogo.spec.ts`.

### Regresión del parcial 1
`e2e/tests/06-regresion.spec.ts`: una prueba por cada uno de los 8 defectos intencionales corregidos (`correccion-parcial-1.md`), desde la interfaz: día del vencimiento vigente (CP-PAG-10), PENDIENTE/ANULADO sin vigencia (CP-ACC-07), cédula de 9 dígitos (CP-CLI-06), correo duplicado con otra capitalización (CP-CLI-15), precio 0 (CP-MEM-02), nombre de membresía en minúsculas (CP-MEM-01), doble entrada (CP-ACC-08) y permanencia en minutos (CP-ACC-02).

---

## 5. Plan de estrés con JMeter 5.6.3

### 5.1 Entorno
- Back con `NODE_ENV=production` contra **PostgreSQL local en Docker** (nunca una base remota). Base reiniciada y con semilla antes de cada perfil.
- JMeter en la misma máquina (registrar CPU, RAM, versión de Node y de Java en el informe). Heap de JMeter: `set HEAP=-Xms1g -Xmx2g`.
- El plan se arma en la **GUI** y se ejecuta **siempre por CLI**; los listeners gráficos se desactivan al ejecutar.
- El rate limit del login (CP-AUTH-09) se configura por variable de entorno (por ejemplo `RATE_LIMIT_LOGIN_MAX`) y se **eleva** en los perfiles de rendimiento; su efecto se prueba aparte.

### 5.2 Estructura del plan `pruebas/jmeter/gimnasio.jmx`
- **Test Plan** con variables leídas por propiedad: `host=${__P(host,localhost)}`, `puerto=${__P(puerto,3000)}`, `hilos=${__P(hilos,50)}`, `rampup=${__P(rampup,30)}`, `duracion=${__P(duracion,300)}`. La contraseña del admin entra con `-Jclave=***` y **no se guarda** en el `.jmx`.
- **HTTP Request Defaults** (host, puerto) y **HTTP Header Manager** (`Content-Type: application/json`, `Authorization: Bearer ${token}`).
- **Thread Group** con *scheduler* (duración) y "same user on each iteration".
- **Once Only Controller → Login**: `POST /api/auth/login` + **JSON Extractor** `token = $.token`.
- **CSV Data Set Config** `pruebas/jmeter/datos/cedulas.csv`: cédulas válidas pregeneradas y únicas (el algoritmo de la sección 3.3), compartidas entre hilos y sin reciclar.
- Escenario por iteración (los datos se encadenan con extractores JSON):
  1. `POST /api/clientes` (email `jm_${__threadNum}_${__counter(FALSE)}@carga.local`) → extrae `id_cliente`.
  2. `POST /api/pagos` con la membresía semilla y la fecha de hoy (`${__time(yyyy-MM-dd)}`).
  3. `POST /api/accesos/entrada` → `POST /api/accesos/salida`.
  4. Lecturas: `GET /api/clientes/${id_cliente}`, `GET /api/accesos/dentro`, `GET /api/reportes/vencimientos/por-vencer`.
- **Response Assertion** por sampler (201/200 esperados) y **Duration Assertion** (2000 ms).
- **Uniform Random Timer** (500 ms ± 500 ms) como tiempo de pensamiento en el perfil de carga; sin timer en estrés y pico.
- Un **Thread Group aparte "Login"** (solo login en bucle) para medir el costo de bcrypt.

### 5.3 Perfiles

| Perfil | Objetivo | Hilos | Ramp-up | Duración | Endpoints |
|---|---|---|---|---|---|
| **Carga** | Comportamiento con la demanda esperada | 50 de negocio (35 recepción, 12 consultas, 3 catálogo) + 5 login + 1 errores | 30 s | 5 min | escenario completo + lecturas + errores controlados |
| **Estrés** | Encontrar el punto de quiebre | escalones 100 → 200 → 300 (una corrida por escalón con `-J`); 400 se intentó y el equipo se quedó sin memoria, no hace falta porque el quiebre está en 200 | 30 s | 2 min por escalón | escenario completo y login |
| **Pico** | Ráfaga repentina y recuperación | 20 base → +280 de golpe (300 en total) → 20 | 5 s para el pico | 1 min de pico, 2 min de recuperación | `POST /api/accesos/entrada`, `/salida`, `POST /api/auth/login` |

Además, **CP-ACC-13** (carrera de doble entrada): 20 hilos con el mismo `id_cliente`, un *Synchronizing Timer*, aserción 201|409 por petición y un tearDown que exige una sola entrada abierta.

Valores reales de cada perfil: `pruebas/jmeter/perfiles/*.properties`. Resultados: [`resultados-estres-jmeter.md`](resultados-estres-jmeter.md).

### 5.4 Métricas
Throughput (peticiones/s), tiempo promedio, mediana, **p90, p95 y p99**, máximo, **% de error** por sampler y total, y KB/s. También CPU y memoria del proceso Node (Administrador de tareas o `docker stats` para PostgreSQL).

### 5.5 Criterios de aprobado

| Perfil | Criterio |
|---|---|
| Carga | **Error = 0 %**; p95 < 500 ms en lecturas, < 800 ms en escrituras y < 1000 ms en login; throughput ≥ 50 req/s; `GET /health/db` responde 200 al terminar |
| Estrés | Se documenta el **punto de quiebre** (primer escalón con error > 5 % o p95 > 2 s); no hay 500 con detalles internos; el servicio se recupera sin reiniciar |
| Pico | Error ≤ 5 % durante el pico; tras 2 min de recuperación el p95 vuelve al valor de carga ±20 %; ningún proceso se cae |
| Carrera (CP-ACC-13) | Exactamente una entrada abierta por cliente en la base al terminar |

### 5.6 Ejecución por CLI y reporte HTML (PowerShell)

```powershell
# Desde la raíz del repo; JMeter fuera del repo (no se versiona)
$JM = "C:\ruta\apache-jmeter-5.6.3\bin\jmeter.bat"

# Carga
& $JM -n -t pruebas\jmeter\gimnasio.jmx `
  -Jhost=localhost -Jpuerto=3000 -Jhilos=50 -Jrampup=30 -Jduracion=300 -Jclave=*** `
  -l pruebas\jmeter\resultados\carga.jtl `
  -e -o pruebas\jmeter\reportes\carga

# Estrés: un escalón por corrida (la carpeta de -o debe no existir o estar vacía)
foreach ($h in 100,200,300,400,500) {
  & $JM -n -t pruebas\jmeter\gimnasio.jmx -Jhilos=$h -Jrampup=60 -Jduracion=300 -Jclave=*** `
    -l "pruebas\jmeter\resultados\estres-$h.jtl" -e -o "pruebas\jmeter\reportes\estres-$h"
}

# Regenerar el reporte HTML desde un .jtl existente
& $JM -g pruebas\jmeter\resultados\carga.jtl -o pruebas\jmeter\reportes\carga-regenerado
```

El reporte queda en `pruebas/jmeter/reportes/<perfil>/index.html` (Dashboard con APDEX, percentiles, throughput y errores) y `statistics.json`. Los `.jtl` y los reportes se agregan a `.gitignore`; al informe se llevan capturas y la tabla de `statistics.json`.

---

## 6. Plan de seguridad con OWASP ZAP 2.17.0

### 6.1 Alcance
- Objetivo: **solo** `http://localhost:3000` (back con PostgreSQL de Docker y datos semilla). El front `http://localhost:4200` se escanea en pasivo (cabeceras del servidor de desarrollo no aplican a producción; se documenta).
- Entrada: `pruebas/zap/openapi.json` (OpenAPI 3.0 del gimnasio, se escribe en la F6 a partir del inventario de la sección 2, con ejemplos válidos para que ZAP llegue a la lógica y no se quede en 400).
- Fuera de alcance: bases remotas, Docker, red del host.

### 6.2 Procedimiento
1. **Línea base** (antes de los controles): escaneo pasivo + activo; reporte `pruebas/zap/reportes/zap-antes.html`.
2. Aplicar los controles de 6.4 (ya aplicados en la fase 2).
3. **Re-escaneo** con la misma política; reporte `zap-despues.html`; tabla comparativa en el informe.

En GUI (como en P2): *Import → OpenAPI definition from file* con URL objetivo `http://localhost:3000` → contexto "Gimnasio" con la URL base `http://localhost:3000.*` → *Active Scan* sobre el contexto → *Report → Traditional HTML*.

Por consola (opcional, sin Docker): `zap.bat -cmd -autorun pruebas\zap\gimnasio-zap.yaml` con un plan de *Automation Framework* (jobs `openapi`, `passiveScan-wait`, `activeScan`, `report`).

### 6.3 Autenticación con JWT
- Se obtiene el token con `POST /api/auth/login` (manual o con un script de autenticación del contexto).
- Se inyecta con **Options → Replacer**: tipo *Request Header*, cadena `Authorization`, reemplazo `Bearer <token>` (el token se pega en la sesión, no se guarda en archivos versionados; en el informe aparece como `***`).
- Expiración del JWT para el escaneo: el token dura 1 h; si el escaneo es más largo, se regenera.
- Se hace **también** un escaneo **sin** token para verificar que todo `/api/*` responde 401 (CP-AUTH-05) y que no hay rutas olvidadas sin proteger.

### 6.4 Controles del back (implementados en la fase 2)

| Control | Implementación prevista | Caso |
|---|---|---|
| Cabeceras seguras | `helmet()` con CSP `default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` (la API solo sirve JSON), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin` | CP-SYS-06 |
| Sin `X-Powered-By` | `app.disable('x-powered-by')` (helmet también lo quita) | CP-SYS-06 |
| CORS restringido | `cors({ origin: [CORS_ORIGIN], methods: [...], allowedHeaders: ['Content-Type','Authorization'] })` con `CORS_ORIGIN=http://localhost:4200` en local; nunca `*` | CP-SYS-07, 08 |
| Rate limit | `express-rate-limit`: login 10 intentos **fallidos** / min por IP; general 300 req / min por IP en `/api`; todo configurable (`RATE_LIMIT_*`) y desactivable con `RATE_LIMIT_ENABLED=false` para JMeter | CP-AUTH-09 |
| Autenticación | JWT HS256 con `JWT_SECRET` (≥ 32 bytes, en `.env`), expiración 1 h, algoritmo fijado al verificar (rechaza `none`), contraseña con bcrypt | CP-AUTH-01 a 08 |
| Validación de entrada | Ya existía por módulo; se agregó: límite de cuerpo `express.json({ limit: BODY_LIMIT })` (10 kb, responde 413) y traducción de `22003`/`22P02` a 400 en `manejadorErrores.js` | CP-SYS-09, 10 |
| Errores sin filtración | Ya existe el 500 genérico; se agrega el 413 y el 429 en formato JSON | CP-SYS-04, 05 |

Dependencias instaladas en la fase 2: `helmet`, `cors`, `express-rate-limit`, `jsonwebtoken`, `bcryptjs`. Código: `src/shared/seguridad.js`, `src/config/seguridad.js`, `src/modules/auth/`.

### 6.5 Mapeo OWASP

| OWASP Top 10:2025 | Riesgo en este sistema | Control / caso |
|---|---|---|
| A01 Broken Access Control | Hoy toda la API es pública | Middleware JWT en `/api/*` (CP-AUTH-05 a 08), guard del front (CP-AUTH-16) |
| A02 Security Misconfiguration | Sin cabeceras, `X-Powered-By`, CORS por definir | helmet, CORS restringido (CP-SYS-06 a 08) |
| A03 Software Supply Chain Failures | Dependencias npm del back y del front | `npm audit --omit=dev` sin High/Critical en CI; versiones fijadas en `package-lock.json` |
| A04 Cryptographic Failures | Contraseña del admin y secreto JWT | bcrypt, `JWT_SECRET` fuerte fuera del repo; TLS en producción (`DB_SSL=true` con un servidor remoto) |
| A05 Injection | SQL en repositorios | Ya usan consultas parametrizadas (`$1`); ZAP SQLi activo debe dar 0 alertas |
| A06 Insecure Design | Doble entrada concurrente | Índice único parcial de la migración 001 (CP-ACC-13) |
| A07 Authentication Failures | Fuerza bruta en login, enumeración de usuarios | Rate limit (CP-AUTH-09), mensaje único (CP-AUTH-02/03), expiración (CP-AUTH-07) |
| A08 Software or Data Integrity Failures | Token manipulado | Verificación de firma y algoritmo (CP-AUTH-06) |
| A09 Security Logging and Alerting Failures | Sin registro de logins fallidos | Log de intentos fallidos y 429 (sin datos sensibles) |
| A10 Mishandling of Exceptional Conditions | Ids enormes → 500 | Traducción de `22003` a 400 (CP-SYS-10); 500 genérico ya existe |

| OWASP API Security Top 10:2023 | Aplicación | Control / caso |
|---|---|---|
| API1 BOLA | Un único rol administrador: no hay objetos de otros usuarios | Documentar el supuesto; si aparecen más roles, revisar |
| API2 Broken Authentication | Login nuevo | CP-AUTH-01 a 09 |
| API3 Broken Object Property Level Authorization | Los servicios ya construyen el objeto validado (no hay asignación masiva de `id_*` ni de `fecha_vencimiento`) | Caso: enviar `fecha_vencimiento`, `id_pago` y campos extra en `POST /api/pagos` → se ignoran (IB pg-mem, existe F7 `tests/integracion/integridad.integracion.test.js`) |
| API4 Unrestricted Resource Consumption | Sin límites de cuerpo ni de tasa; listados sin paginación | Límite 10 kb, rate limit, JMeter (sección 5) |
| API5 Broken Function Level Authorization | Todo es admin | Middleware en todas las rutas de escritura y lectura |
| API6 Unrestricted Access to Sensitive Business Flows | Entrada/salida y pagos en ráfaga | Rate limit general; CP-ACC-13 |
| API7 SSRF | No hay llamadas salientes | No aplica (se documenta) |
| API8 Security Misconfiguration | Igual que A02 | CP-SYS-06 a 09 |
| API9 Improper Inventory Management | Rutas sin documentar | `openapi.json` completo y escaneo sin token |
| API10 Unsafe Consumption of APIs | No consume APIs externas | No aplica |

### 6.6 Hallazgos de P2 (API de reservas) y si aplican aquí

| Hallazgo en P2 | ¿Aplica al gimnasio hoy? | Evidencia en el código | Acción |
|---|---|---|---|
| CSP incompleta (10055, Medium) | **Sí, peor**: no había ninguna cabecera CSP (no había helmet) | `src/app.js` no usaba helmet | **Corregido (fase 2)**: helmet con `default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` |
| CORS abierto `*` (10098, Medium) | **No aplicaba**: no había middleware CORS (el navegador bloqueaba también al front) | `src/app.js` | **Prevenido (fase 2)**: `cors({ origin: CORS_ORIGIN })`; la configuración rechaza `*` al arrancar |
| 500 en el registro (90022, Low) | **Parcialmente**: un id mayor que `INTEGER` daba 500 (`22003` no traducido; confirmado contra Docker) | `src/shared/manejadorErrores.js` | **Corregido (fase 2)**: 400; también 413 en JSON para cuerpos grandes y 429 en JSON |
| `X-Powered-By: Express` (10037, Low) | **Sí** | Express lo envía por defecto | **Corregido (fase 2)**: `app.disable('x-powered-by')` + helmet |
| Falta `X-Content-Type-Options: nosniff` | **Sí** | Sin helmet | **Corregido (fase 2)**: helmet |

---

## 7. Hoja de ruta (F0 a F8)

Numeración única para todo el parcial; las referencias «(Fn)» de este plan, de la matriz y de la guía de réplica usan estas fases.

| Fase | Contenido | Definition of Done | Estado |
|---|---|---|---|
| **F0. Corrección del parcial 1** | Defectos del parcial 1 corregidos con sus pruebas (`docs/correccion-parcial-1.md`) | Cada defecto con prueba que falla antes y pasa después; Jest en verde | Hecha |
| **F1. Plan de pruebas** | Este plan (inventario real de 26 endpoints, casos CP-*, flujos E2E, JMeter, ZAP), `matriz-trazabilidad.md` y `estrategia-tdd-front.md` | Cada endpoint con caso válido, erróneo y fila en la matriz (sección 9) | Hecha |
| **F2. Back: JWT, seguridad y Docker** | `docker-compose.yml` con PostgreSQL 16 (puerto 5433) que carga `schema.sql` + migraciones 001 y 002; `DB_SSL` configurable; módulo `auth` (login JWT, middleware) y semilla idempotente del admin; helmet, CORS, rate limit, límite de cuerpo; tests adaptados con `tests/helpers/token.js`; Postman con login; `docs/guia-replica.md` | Docker *healthy* con 5 tablas; login devuelve token contra Docker; `npm run test:cov` ≥ 90 %; lint sin errores; newman 7 colecciones × 2 rondas sin fallos | Hecha |
| **F3. Front: base, Clientes y Membresías (TDD)** | Angular 22 + Vitest en `frontend/`: `AuthService`, interceptor, guards, login, layout, errores HTTP en español, CRUD de clientes y membresías | CP-AUTH-11 a 16 y UF de clientes y membresías en verde; cobertura del front ≥ 90 %; `ng build` sin avisos; login real contra el back | Hecha (249 pruebas, 100 %) |
| **F4. Front: Pagos, Accesos y Reportes (TDD)** | Pagos (lista con estado PAGADO/PENDIENTE/ANULADO/Vencido, registro con monto y vencimiento estimado, renovación y anulación), control de acceso (entrada, salida, dentro, historial) y reportes (vencimientos, morosos y asistencia); barra lateral completa; `ng lint` con angular-eslint | Casos UF de pagos, accesos y reportes en verde; cobertura del front ≥ 90 %; `ng build` y `ng lint` sin errores; flujo real con `curl.exe` contra Docker | Hecha (444 pruebas, 100 %) |
| **F5. E2E con Playwright** | `e2e/` con `playwright.config.ts` (Chromium y Firefox, `webServer` para back y front), flujos FE-01 a FE-04 usando los `data-testid` del front | 0 fallos en ambos navegadores; reporte HTML; trazas solo en fallos; datos únicos por ejecución | Hecha (50 pruebas × 2 navegadores, 2 corridas seguidas en verde, base limpia al terminar) |
| **F6. JMeter y OWASP ZAP** | `pruebas/jmeter/gimnasio.jmx`, CSV de cédulas y perfiles de la sección 5; `pruebas/zap/openapi.json`, escaneo antes/después (sección 6) | Reportes HTML de carga, estrés y pico con los criterios de 5.5; punto de quiebre documentado; ZAP con 0 High y 0 Medium en el re-escaneo | Hecha: carga aprobada (85 req/s, p95 311 ms, 0 %); quiebre en 200 hilos; pico no aprobado (riesgo documentado); ZAP sin alertas reales altas o medias; 3 correcciones con TDD ([`resultados-estres-jmeter.md`](resultados-estres-jmeter.md), [`resultados-seguridad-zap.md`](resultados-seguridad-zap.md)) |
| **F7. Cobertura 90/90, SonarQube y CI** | Bug de hora (fecha de negocio en `APP_TZ`, CP-ACC-15, CP-REP-09, CP-SYS-11); casos UB pendientes del back (CP-CLI-08 a 10, CP-MEM-03 a 06, CP-CLI-20 y CP-MEM-07 con pg-mem, API3); `sonar-project.properties` con `frontend/src` y `lcov` de ambos lados; CI con jobs `back`, `front` y `e2e` | Back y front ≥ 90 % en las 4 métricas; quality gate OK; CI en verde | Hecha: Jest 537 (98,09 / 96,68 / 97,90 / 98,04 %), Vitest 455 (100 %), E2E 102/102 (50 por navegador + preparación y limpieza), 0 flaky; Sonar: 0 bugs, 0 vulnerabilidades, 0 hotspots, cobertura 98,7 %; gate OK con 0 issues (tras las excepciones EX-1 y EX-2 de la sección 8.3); CI validado en local, falta su primera corrida en GitHub |
| **F8. Informe final** | Informe con evidencias de todas las fases, README actualizado (el alcance ya no es «solo back-end») | Informe entregado; criterios CA-1 a CA-8 de la sección 1.3 verificados | Pendiente |


---

## 8. Riesgos y supuestos

### 8.1 Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Al proteger todo con JWT, las pruebas que usan `crearApp` dejaban de pasar | Alto | **Resuelto (fase 2)**: solo afectó a `tests/app.test.js` y `tests/integracion/flujo.integracion.test.js` (los de router montan el router sin middleware); se les agregó el token con `tests/helpers/token.js` |
| `src/config/db.js` forzaba SSL y PostgreSQL de Docker no tiene SSL | Alto | **Resuelto (fase 2)**: `DB_SSL` (y sin SSL por defecto con host local) |
| El rate limit del login choca con JMeter | Medio | Límite configurable por entorno; prueba de 429 aparte |
| bcrypt domina el tiempo del login bajo carga | Medio | Login una vez por hilo (*Once Only Controller*); hilo aparte para medir el login |
| Datos de carga duplicados (cédula, email, pago del mismo día) generan 409 y ensucian el % de error | Medio | CSV de cédulas únicas, emails con contador, un cliente nuevo por iteración |
| Carrera de doble entrada (CP-ACC-13) sin el índice único | Medio | Aplicar `001-integridad.sql` en Docker (fase 2); en una base remota, solo con el diagnóstico previo |
| Cobertura del front < 90 % por plantillas y ramas de error HTTP | Medio | TDD desde el inicio; probar cada rama de error con `HttpTestingController` |
| Puertos ocupados (3000 lo usan también P2 y Lab4) | Bajo | Cerrar esos proyectos; `PORT` configurable |
| Ejecutar ZAP o JMeter contra una base remota por error | Alto | `.env` de Docker separado; verificar `GET /health/db` y la URL en el informe antes de cada corrida |
| `pg-mem` no reproduce todos los errores de PostgreSQL (por ejemplo `22003`, y la FK al borrar llega **sin** el código `23503`, detectado en la F7) | Bajo | Confirmar CP-SYS-10 contra Docker; en integración, `tests/integracion/baseEnMemoriaConCodigos.js` pone el código real (el E2E contra Docker confirma el 409) |
| La entrada valida la vigencia con la fecha **UTC** (`extraerFechaYMD` usa `toISOString`), mientras pagos y reportes usan la fecha **local** del servidor (`hoy()`) | Medio | Detectado en la F4 al leer `acceso.servicio.js`: en Ecuador (UTC-5), desde las 19:00 la entrada se evalúa con el día siguiente, así que un cliente cuyo pago vence hoy sería rechazado con 422 esa noche. **Resuelto (F7)**: `extraerFechaYMD` usa la fecha de negocio (`APP_TZ`, por defecto America/Guayaquil) de `src/shared/fechas.js`; CP-ACC-15 con relojes a las 18:59, 19:00 y 23:59 |
| El reporte de asistencia filtra `[desde, hasta + 1 día)` contra la hora de entrada guardada en **UTC** (`reporte.asistencia.repositorio.js`), mientras «hoy» es la fecha **local** | Medio | Detectado en la F5 al escribir FE-01: en Ecuador, una visita después de las 19:00 no aparece en el reporte que termina hoy y una de ayer después de las 19:00 cuenta como de hoy. **Resuelto (F7)**: cada visita cuenta en su fecha de negocio (la consulta amplía un día y el servicio filtra con `fechaNegocio`); CP-REP-09. La E2E ya consulta la asistencia de hoy (excepción EX-3, sección 8.3) |
| Un pago con `fecha_pago` futura no cuenta para la vigencia ni para «por vencer» hasta esa fecha | Bajo | Comportamiento del back confirmado en la prueba real de la F4 (la renovación del mismo día con la misma membresía da 409 por duplicado). El front lo refleja: el vencimiento estimado y el aviso de renovación usan `GET /api/pagos/vigencia/:id?fecha=<fecha_pago>` |

### 8.3 Excepciones documentadas a la regla «no editar pruebas existentes» (F7)

La regla de la F7 era agregar pruebas sin modificar las existentes. El equipo autorizó cuatro excepciones, solo para lo indicado y **sin cambiar lo que verifican**:

| # | Archivo | Motivo | Cambio | Qué sigue verificando |
|---|---|---|---|---|
| EX-1 | `frontend/src/app/core/http/mensaje-error.spec.ts` | SonarQube `typescript:S5976`: 4 pruebas con la misma forma | Los casos sin cuerpo 429 (sin Retry-After), 413, 0 y 418 pasan a un solo `it.each` | Los mismos 4 estados con los mismos 4 mensajes exactos (siguen siendo 4 ejecuciones) |
| EX-2 | `frontend/src/app/layout/shell/shell.spec.ts` (línea 76) y `shell.html` | SonarQube `Web:S6822`: `role="status"` es redundante en `<output>` (rol implícito) | La aserción comprueba `tagName === 'OUTPUT'` en vez del atributo `role`; se quita el `role="status"` sobrante | Que el mensaje de éxito se anuncia como estado (ahora por el elemento nativo) y su texto |
| EX-3 | `e2e/tests/02-flujo-completo.spec.ts` (paso 7b) | El rodeo «hasta = mañana» existía por el bug de hora (riesgo de la sección 8.1), corregido en la F7 | El reporte de asistencia se consulta con `desde = hasta = hoy` | 1 visita cerrada del cliente en la asistencia de hoy (CP-REP-07, CP-REP-08), ahora sin depender de la hora |
| EX-4 | `e2e/tests/05-flujo-errores.spec.ts` (CP-ACC-07 «sin pagos», línea 264) | En el CI falló en Firefox (intento y reintento): la prueba no creaba membresía y, con la base del CI vacía, `/pagos/nuevo` mostraba «No hay membresías en el catálogo» en lugar del formulario (snapshot del artefacto `reporte-playwright`). En local pasaba por una membresía sobrante en la base | Se agrega `await escenario.membresia();` después de crear el cliente (el fixture la borra al terminar) | El 422 `Membresía vencida o inexistente` y que el enlace abre `/pagos/nuevo?cliente=<id>` con ese cliente preseleccionado (CP-ACC-07, CP-ACC-14) |

### 8.2 Supuestos (a confirmar)
1. **Angular 22** (en P2 se usó 22.2.7 con Vitest 5 y el builder de pruebas de Angular): se usará la última 22.x estable.
2. Estructura del repo: front en `frontend/`, E2E en `e2e/` (Playwright en TypeScript), JMeter en `pruebas/jmeter/`, ZAP en `pruebas/zap/`.
3. Un solo usuario **administrador** creado por semilla (correo y contraseña por variables de entorno, nunca en el repo); no hay registro público.
4. Login con `{ email, password }`; respuesta 401 `Credenciales inválidas` tanto para usuario inexistente como para clave mala (en P2 era 404/401).
5. Token guardado en `sessionStorage` y enviado como `Authorization: Bearer` (no cookies, así no se necesita protección CSRF).
6. JWT con expiración de 1 h y sin refresh token.
7. Puertos: back 3000, front 4200.
8. La cobertura del 90 % se mide por separado en back (Jest) y front (Vitest), cada una en las cuatro métricas.
9. Los defectos intencionales del parcial 1 ya se corrigieron (`docs/correccion-parcial-1.md`) y no se reintroducen.

---

## 9. Verificación de cobertura del inventario

Cada endpoint tiene al menos un caso VÁLIDO, uno ERRÓNEO y fila en la matriz.

| Endpoint | Caso válido | Caso erróneo | En la matriz |
|---|---|---|---|
| E01 `GET /health` | CP-SYS-01 | CP-SYS-04 (ruta/método inexistente) | RF-SYS-01 |
| E02 `GET /health/db` | CP-SYS-02 | CP-SYS-03 | RF-SYS-01 |
| E03 `POST /api/auth/login` | CP-AUTH-01 | CP-AUTH-02, 03, 04, 09 | RF-AUTH-01 |
| E04 `GET /api/clientes` | CP-CLI-01 | CP-AUTH-05 | RF-CLI-04 |
| E05 `GET /api/clientes/:id` | CP-CLI-02 | CP-CLI-03, 04 | RF-CLI-04 |
| E06 `POST /api/clientes` | CP-CLI-05, 10 | CP-CLI-06 a 09, 11 a 15 | RF-CLI-01, 02 |
| E07 `PUT /api/clientes/:id` | CP-CLI-16 | CP-CLI-17, 18 | RF-CLI-03 |
| E08 `DELETE /api/clientes/:id` | CP-CLI-19 | CP-CLI-20, 21 | RF-CLI-05 |
| E09 `POST /api/membresias` | CP-MEM-01 | CP-MEM-02 a 07 | RF-MEM-01 |
| E10 `GET /api/membresias` | CP-MEM-08 | CP-AUTH-05 | RF-MEM-02 |
| E11 `GET /api/membresias/:id` | CP-MEM-09 | CP-MEM-10 | RF-MEM-02 |
| E12 `PUT /api/membresias/:id` | CP-MEM-11 | CP-MEM-12 | RF-MEM-03 |
| E13 `DELETE /api/membresias/:id` | CP-MEM-13 | CP-MEM-14 | RF-MEM-04 |
| E14 `POST /api/pagos` | CP-PAG-01, 02, 03 | CP-PAG-04 a 07 | RF-PAG-01, 02 |
| E15 `GET /api/pagos` | CP-PAG-08 | CP-PAG-08 (id inválido) | RF-PAG-04 |
| E16 `GET /api/pagos/vigencia/:idCliente` | CP-PAG-10 | CP-PAG-11 | RF-PAG-05 |
| E17 `GET /api/pagos/:id` | CP-PAG-09 | CP-PAG-09 (404/400) | RF-PAG-04 |
| E18 `PATCH /api/pagos/:id/estado` | CP-PAG-12 | CP-PAG-13, 14 | RF-PAG-03 |
| E19 `POST /api/accesos/entrada` | CP-ACC-01, 15 | CP-ACC-04 a 08, 13 | RF-ACC-01 |
| E20 `POST /api/accesos/salida` | CP-ACC-02, 03 | CP-ACC-04, 06, 09, 10 | RF-ACC-02 |
| E21 `GET /api/accesos/dentro` | CP-ACC-11 | CP-AUTH-05 | RF-ACC-03 |
| E22 `GET /api/accesos` | CP-ACC-12 | CP-ACC-12 (id inválido) | RF-ACC-04 |
| E23 `GET .../por-vencer` | CP-REP-01 | CP-REP-02 | RF-REP-01 |
| E24 `GET .../morosos` | CP-REP-03 | CP-REP-04 | RF-REP-02 |
| E25 `GET /api/reportes/asistencia` | CP-REP-05, 09 | CP-REP-06 | RF-REP-03 |
| E26 ruta inexistente | — (no tiene camino feliz) | CP-SYS-04 | RF-SYS-02 |
