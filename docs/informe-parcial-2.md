# Informe del segundo parcial: pruebas de un sistema de gestión de gimnasio

**Universidad de las Fuerzas Armadas ESPE**
Departamento de Ciencias de la Computación, Carrera de Software
Asignatura: Pruebas de Software, NRC 36843
Docente: Ing. Luis Castillo, Mgtr.
Periodo: septiembre 2026 – febrero 2027

**Integrantes**
- Maycol Celi
- Rubén Bustos
- Andres Espinosa
- Danny Tiupul

**Fecha:** 12 de diciembre de 2026
**Repositorio:** <https://github.com/xMaycol08/Gimnasio_PruebasSoftware> (rama `feat/parcial-2`, commit `5316517`)

---

## Resumen

Este informe documenta las pruebas del Sistema de Gestión de Gimnasio, formado por una API REST en Node.js y Express y un front-end en Angular 22 conectado a ella mediante JWT. Primero se corrigieron los ocho defectos intencionales del primer parcial. Después se diseñó un plan con 26 endpoints, 106 casos de prueba y una matriz de trazabilidad de 50 requisitos. El back alcanzó 537 pruebas con Jest y 98,09 % de cobertura de sentencias. El front alcanzó 455 pruebas con Vitest y 100 % en las cuatro métricas. Los flujos de principio a fin se validaron con 102 pruebas de Playwright en Chromium y Firefox. Con JMeter, el perfil de carga se aprobó (85,07 req/s, p95 de 311 ms y 0 % de error) y el punto de quiebre del estrés quedó en 200 hilos. El perfil de pico no se aprobó: 91,87 % de error durante la ráfaga. OWASP ZAP no reportó alertas reales altas ni medias y permitió corregir un error 500. SonarQube cerró con el Quality Gate en OK, 0 issues y 98,7 % de cobertura. La integración continua en GitHub Actions terminó en verde después de revelar dos dependencias del entorno local.

**Palabras clave:** pruebas de software, TDD, cobertura de código, pruebas E2E, pruebas de estrés, OWASP ZAP, SonarQube, integración continua.

---

## 1. Introducción

El proyecto de la asignatura es un sistema de gestión de gimnasio con cuatro entidades de negocio: clientes, membresías, pagos y accesos. Las membresías se venden a los clientes, cada compra se registra como un pago que fija la fecha de vencimiento, y cada entrada o salida queda registrada como un acceso. Solo los clientes con membresía vigente pueden ingresar. El dominio tiene fechas, estados (vigente, vencido, pendiente, anulado) y reglas de integridad, así que admite técnicas de diseño de casos como valores límite, particiones de equivalencia, tablas de decisión y transiciones de estado.

En el primer parcial el alcance era solo el back-end, con un umbral de cobertura del 70 % y defectos intencionales sembrados en cada módulo. El segundo parcial amplió ese alcance. Se agregaron autenticación con JWT y un front-end en Angular, y se pidió probar el sistema completo por niveles: pruebas unitarias y de integración del back y del front, pruebas de principio a fin, pruebas de rendimiento, pruebas de seguridad, análisis estático e integración continua.

Este informe presenta los objetivos, el marco teórico, el procedimiento seguido en las fases F0 a F7 y los resultados obtenidos, incluidos los que no cumplieron el criterio de aprobación. Las cifras provienen de los documentos del repositorio (`docs/`), de los reportes generados por las herramientas y de la corrida #39 del CI.

## 2. Objetivos

### 2.1 Objetivo general

Verificar la calidad del Sistema de Gestión de Gimnasio (API y front-end conectados) con pruebas automatizadas en todos los niveles de la pirámide, pruebas no funcionales de rendimiento y seguridad, análisis estático e integración continua, con evidencia reproducible.

### 2.2 Objetivos específicos

1. Alcanzar una cobertura de al menos **90 %** en sentencias, ramas, funciones y líneas, por separado en el back (Jest) y en el front (Vitest).
2. Probar, para cada uno de los 26 endpoints, al menos un caso válido y uno erróneo, y validar con Playwright **flujos completos** de principio a fin en Chromium y Firefox, incluida la regresión de los 8 defectos del primer parcial.
3. Medir con **Apache JMeter** el comportamiento bajo carga, estrés y pico. El perfil de carga debe terminar con 0 % de error, y el ensayo debe identificar el punto de quiebre.
4. Escanear la API con **OWASP ZAP** y terminar el re-escaneo con 0 alertas altas y 0 medias, con las bajas justificadas.
5. Conectar el front con el back: cada pantalla consume la API real con un JWT, y el control de calidad (lint, pruebas, cobertura y E2E) se ejecuta en **GitHub Actions** con el Quality Gate de SonarQube en OK.

## 3. Marco teórico

**Pirámide de pruebas.** Propone muchas pruebas unitarias, rápidas y baratas; menos pruebas de integración; y pocas pruebas de extremo a extremo, que son lentas y más frágiles (Cohn, 2009). En este proyecto la base la forman Jest y Vitest, el nivel intermedio Supertest con pg-mem, y la cima Playwright.

**Niveles de prueba.** Una *prueba unitaria* aísla una función o componente y reemplaza sus dependencias con dobles de prueba. Una *prueba de integración* ejercita varios componentes juntos; aquí, la aplicación Express completa contra una base PostgreSQL en memoria (pg-mem). Una *prueba de extremo a extremo* (E2E) maneja un navegador real contra el front y la API desplegados, como lo haría un usuario.

**TDD y patrón AAA.** El desarrollo guiado por pruebas sigue el ciclo rojo, verde y refactorización: primero se escribe una prueba que falla por la razón correcta, después el código mínimo que la hace pasar, y por último se mejora el diseño sin cambiar el comportamiento (Beck, 2002). Cada prueba se organiza en tres bloques, *Arrange* (preparar), *Act* (ejecutar) y *Assert* (verificar), lo que facilita su lectura (ver `docs/estrategia-tdd-front.md`).

**Cobertura de código.** Mide qué proporción del código ejecutan las pruebas, en cuatro métricas: sentencias, ramas, funciones y líneas. Una cobertura alta no garantiza la ausencia de defectos, pero una baja indica código sin verificar. El umbral del 90 % se configuró para que el comando falle si la cobertura baja de ese valor.

**Pruebas de rendimiento.** Una *prueba de carga* simula el uso esperado y comprueba los tiempos de respuesta. Una *prueba de estrés* aumenta la concurrencia por escalones hasta encontrar el punto de quiebre. Una *prueba de pico* aplica una ráfaga súbita y observa si el sistema la absorbe y se recupera. Las métricas habituales son el throughput (peticiones por segundo), los percentiles de tiempo (p90, p95, p99) y el porcentaje de error.

**Seguridad: OWASP Top 10 y DAST.** El OWASP Top 10 (2021) clasifica los riesgos más frecuentes de las aplicaciones web, como el control de acceso roto (A01), la inyección (A03) y la configuración insegura (A05). Las pruebas dinámicas de seguridad (DAST) atacan la aplicación en ejecución sin ver su código. OWASP ZAP las automatiza con un escaneo pasivo, que solo observa el tráfico, y uno activo, que envía cargas maliciosas. Un *falso positivo* es una alerta que, tras analizarla, no corresponde a una vulnerabilidad real.

**JWT.** Un JSON Web Token es un conjunto de afirmaciones firmado digitalmente y codificado en tres partes: cabecera, carga y firma (Jones et al., 2015). La API emite un token firmado con HMAC tras el inicio de sesión, y cada petición posterior lo envía en la cabecera `Authorization: Bearer`.

**Calidad estática con SonarQube.** SonarQube analiza el código sin ejecutarlo. Clasifica los hallazgos en bugs, vulnerabilidades, *security hotspots* y *code smells*, mide la duplicación e importa la cobertura desde los informes `lcov`. El *Quality Gate* «Sonar way» decide si el código nuevo puede integrarse.

**Integración continua (CI).** Consiste en compilar y probar automáticamente cada cambio que llega al repositorio. Con GitHub Actions se definen *jobs* en un archivo YAML que se ejecutan en máquinas limpias. Eso detecta dependencias ocultas del entorno de cada desarrollador.

## 4. Procedimiento

### 4.1 Herramientas y versiones

*Tabla 1. Herramientas utilizadas y versiones.*

| Uso | Herramienta | Versión |
|---|---|---|
| Entorno de ejecución | Node.js | 24.22.2 en local; 24 en el CI |
| API REST | Express | 4.22.3 |
| Front-end | Angular (componentes standalone, signals) | 22.3.3 |
| Lenguaje del front | TypeScript | 6.0.3 |
| Pruebas unitarias e integración del back | Jest + Supertest | 30.5.2 + 7.3.1 |
| Base PostgreSQL en memoria para integración | pg-mem | 3.0.14 |
| Pruebas unitarias del front | Vitest (builder de pruebas de Angular, jsdom) | 5.1.2 |
| Pruebas E2E | Playwright (Chromium y Firefox) | 1.66.0 |
| Análisis de estilo | ESLint (back) y angular-eslint (`ng lint`) | 10.13.0 en el back |
| Rendimiento | Apache JMeter (Java 21.0.9) | 5.6.3 |
| Seguridad | OWASP ZAP (Automation Framework) | 2.17.0 |
| Calidad estática | SonarQube Community con sonar-scanner | 26.9 con scanner 8.1.0.6389 |
| Base de datos local | PostgreSQL en Docker (`docker compose`) | 16 |
| Base de datos de producción | PostgreSQL en Supabase | — (no se usa como objetivo de JMeter ni de ZAP) |
| Integración continua | GitHub Actions (`ubuntu-latest`) | — |

### 4.2 Arquitectura

```
Navegador ──> Front Angular 22 (http://localhost:4200)
                 │  HttpClient + interceptor que agrega «Authorization: Bearer <JWT>»
                 ▼
              API Express (http://localhost:3000)
                 │  helmet, CORS restringido, rate limit, límite de cuerpo
                 │  módulos: auth, cliente, membresia, pago, acceso, reporte
                 │  servicio → validaciones → repositorio (SQL parametrizado)
                 ▼
              PostgreSQL 16 (Docker, puerto 5433) · Supabase en producción
```

El back sigue una organización por módulos: cada módulo tiene su router, su servicio, sus validaciones y su repositorio. Un manejador central traduce los errores de PostgreSQL a códigos HTTP (400, 404, 409) con mensajes genéricos. El front replica las validaciones del back con los mismos datos de prueba, así que ambos lados aceptan y rechazan exactamente lo mismo.

![Figura 1. Pantalla de inicio de sesión del front-end](img/app-login.png)

*Figura 1. Pantalla de inicio de sesión del front-end. Fuente: front-end real en http://localhost:4200/login, capturado con Playwright (Chromium, 1440 × 900), 12 de diciembre de 2026.*

![Figura 2. Listado de clientes](img/app-clientes.png)

*Figura 2. Listado de clientes. Fuente: front-end real conectado a la API y a PostgreSQL 16 en Docker, capturado con Playwright, 12 de diciembre de 2026. Datos de ejemplo creados para la captura con los nombres del equipo (cédulas, teléfonos y correos ficticios) y borrados al terminar.*

![Figura 3. Listado de pagos](img/app-pagos.png)

*Figura 3. Listado de pagos, con tres pagos «Pagado» y uno «Pendiente». Fuente: front-end real, capturado con Playwright, 12 de diciembre de 2026. Datos de ejemplo creados para la captura con los nombres del equipo (cédulas, teléfonos y correos ficticios) y borrados al terminar.*

![Figura 4. Control de acceso](img/app-accesos.png)

*Figura 4. Control de acceso: dos personas dentro y el historial. Fuente: front-end real, capturado con Playwright, 12 de diciembre de 2026. Datos de ejemplo creados para la captura con los nombres del equipo (cédulas, teléfonos y correos ficticios) y borrados al terminar.*

### 4.3 Fases del trabajo

*Tabla 2. Fases del segundo parcial (hoja de ruta del plan, sección 7).*

| Fase | Contenido | Resultado |
|---|---|---|
| F0. Corrección del parcial 1 | Los 8 defectos intencionales, corregidos con una prueba que falla antes y pasa después; umbral de cobertura subido de 70 % a 90 % | 359 pruebas en verde; cobertura de sentencias del 96,86 % |
| F1. Plan de pruebas | Inventario real de 26 endpoints, 106 casos CP-*, 4 flujos E2E, planes de JMeter y ZAP, matriz de trazabilidad y estrategia TDD del front | Cada endpoint con un caso válido, uno erróneo y fila en la matriz |
| F2. Back con JWT, seguridad y Docker | Módulo `auth` (login, middleware, semilla del administrador), helmet, CORS, rate limit, PostgreSQL 16 en Docker | Login contra Docker; Jest ≥ 90 %; newman sin fallos |
| F3. Front: base, clientes y membresías (TDD) | Angular 22 con Vitest: servicio de autenticación, interceptor, guards, login, CRUD | 249 pruebas, 100 % de cobertura |
| F4. Front: pagos, accesos y reportes (TDD) | Registro, renovación y anulación de pagos, control de acceso, reportes; `ng lint` | 444 pruebas, 100 % de cobertura |
| F5. E2E con Playwright | Flujos FE-01 a FE-04 y regresión del parcial 1 en Chromium y Firefox | 50 pruebas por navegador, dos corridas seguidas en verde |
| F6. JMeter y OWASP ZAP | Carga, estrés y pico; escaneo antes y después | Carga aprobada; quiebre en 200 hilos; pico no aprobado; 3 correcciones con TDD |
| F7. Cobertura, SonarQube y CI | Bug de hora (fecha de negocio en `APP_TZ`), casos pendientes del back, SonarQube con back y front, CI con tres jobs | Jest 537, Vitest 455, E2E 102/102, Quality Gate OK, CI en verde (#39) |

## 5. Actividades y resultados

### 5.1 Corrección del parcial 1

*Tabla 3. Defectos intencionales del parcial 1 y su corrección (fuente: `docs/correccion-parcial-1.md`).*

| Módulo | Defecto | Solución |
|---|---|---|
| Pagos | El día del vencimiento no se consideraba vigente | Comparación `<=` con la fecha de vencimiento |
| Pagos | Los pagos PENDIENTE o ANULADO daban vigencia | La vigencia exige `estado === 'PAGADO'` |
| Clientes | Se aceptaban cédulas de 9 u 11 dígitos | Expresión regular `/^\d{10}$/` |
| Clientes | Se aceptaba un email duplicado con otra capitalización | Búsqueda con `LOWER(email) = LOWER($1)` |
| Membresías | Se aceptaba el precio 0 | `precio <= 0` se rechaza |
| Membresías | El nombre no se normalizaba | `toLowerCase()` |
| Accesos | Se permitía una doble entrada abierta | `buscarAbiertoPorCliente` → 409 |
| Accesos | La permanencia se calculaba en horas | Cálculo en minutos (`/ (1000 * 60)`) |

Antes de la corrección, `npm run test:cov` ejecutaba 175 pruebas, de las cuales fallaban 17, y la cobertura de sentencias era del 70,52 %. Después se ejecutaron 359 pruebas sin fallos, con 96,86 % de sentencias, 94,79 % de ramas, 96,17 % de funciones y 96,77 % de líneas. También se corrigieron tres defectos no intencionales: los errores CHECK (23514) y de texto demasiado largo (22001) de PostgreSQL pasaron de responder 500 a responder 400, un desfase de 5 horas al guardar fechas en columnas `TIMESTAMP`, y el informe de cobertura del CI, que no se subía cuando fallaban las pruebas.

### 5.2 Pruebas del back con Jest

Las pruebas del back cubren validaciones, servicios, repositorios, routers (Supertest) e integración con pg-mem. La fase F7 agregó los casos de valores límite pendientes (provincia y tercer dígito de la cédula, longitud del correo, límites de precio y duración) y los de integridad referencial con pg-mem. Además corrigió con TDD el **bug de hora**. La entrada al gimnasio evaluaba la vigencia con el día UTC, así que en Ecuador (UTC-5), desde las 19:00, un cliente cuyo pago vencía ese día era rechazado con 422. La corrección introdujo una única regla, la *fecha de negocio* en la zona `APP_TZ` (por defecto `America/Guayaquil`), y probó relojes simulados a las 18:59, 19:00 y 23:59. En la fase roja fallaron 25 de las 33 pruebas nuevas con `TZ=UTC` y 20 de 33 con `TZ=America/Guayaquil`. Después de la corrección pasaron todas en las dos zonas.

*Tabla 4. Resultados de Jest (back).*

| Medida | Valor |
|---|---|
| Pruebas | 537 en 63 archivos, 0 fallos (465 al cerrar la F6) |
| Sentencias | 98,09 % (926/944) |
| Ramas | 96,68 % (437/452) |
| Funciones | 97,90 % (187/191) |
| Líneas | 98,04 % (902/920) |
| Zonas horarias del proceso verificadas | `TZ=UTC` y `TZ=America/Guayaquil` |
| `npm run lint` | 0 problemas |

![Figura 5. Reporte HTML de cobertura de Jest](img/reporte-jest.png)

*Figura 5. Reporte HTML de cobertura de Jest (98,09 % de sentencias, 96,68 % de ramas, 97,9 % de funciones y 98,04 % de líneas). Fuente: `coverage/lcov-report/index.html`, generado por `npm run test:cov` el 12 de diciembre de 2026.*

### 5.3 Pruebas del front con Vitest

El front se desarrolló con TDD desde la fase F3. Las pruebas usan `HttpTestingController` para simular la API, `provideRouter` para la navegación y el patrón AAA. Cada rama de error HTTP (400, 401, 404, 409, 422, 429) tiene su prueba de cómo se ve el mensaje en la interfaz. En la F7, un hallazgo de accesibilidad de SonarQube (regla `Web:S6819`) llevó a reemplazar `role="status"` por el elemento `<output>` en 11 plantillas. Primero se agregó la prueba en rojo `accesibilidad-estado.spec.ts`.

*Tabla 5. Resultados de Vitest (front).*

| Medida | Valor |
|---|---|
| Pruebas | 455 en 36 archivos, 0 fallos (249 en la F3 y 444 en la F4) |
| Sentencias | 100 % (757/757) |
| Ramas | 100 % (431/431) |
| Funciones | 100 % (236/236) |
| Líneas | 100 % (640/640) |
| `ng lint` y `ng build` | Sin problemas ni avisos |

![Figura 6. Reporte de cobertura de Vitest](img/reporte-vitest.png)

*Figura 6. Reporte de cobertura de Vitest (100 % en las cuatro métricas). Fuente: `frontend/coverage/frontend/index.html`, generado por `npm run test:cov` en `frontend/` el 12 de diciembre de 2026.*

### 5.4 Pruebas E2E con Playwright

Las pruebas E2E levantan la API y el front con la configuración `webServer` de Playwright, crean sus propios datos con nombres únicos y los borran al terminar. Un proyecto de preparación y otro de limpieza verifican que la base queda sin datos de prueba.

*Tabla 6. Flujos E2E (fuente: plan, sección 4, y `e2e/tests/`).*

| Flujo | Archivo | Qué verifica |
|---|---|---|
| Inicio de sesión | `01-login.spec.ts` | Login válido, credenciales inválidas con el mismo mensaje, token manipulado o vencido, rutas protegidas sin sesión |
| FE-01 Flujo completo (camino feliz) | `02-flujo-completo.spec.ts` | Del alta del cliente al reporte de asistencia de hoy, de principio a fin |
| FE-02 Renovación y anulación | `03-flujo-pagos.spec.ts` | Pago pendiente sin acceso, renovación que encadena el vencimiento, pago duplicado (409) y anulación |
| FE-03 Catálogo | `04-flujo-catalogo.spec.ts` | Crear, editar, buscar y eliminar membresías y clientes; borrado con pagos rechazado (409) |
| FE-04 Flujo con errores | `05-flujo-errores.spec.ts` | Casos negativos de principio a fin (400, 404, 409, 422) |
| Regresión del parcial 1 | `06-regresion.spec.ts` | Los 8 defectos (D1 a D8) no reaparecen en la interfaz |

Resultado: **102 pruebas** (50 por navegador, más la preparación y la limpieza), 0 fallos y 0 flaky, tanto en local como en la corrida #39 del CI (1,4 min en el CI).

![Figura 7. Reporte HTML de Playwright](img/reporte-playwright.png)

*Figura 7. Reporte HTML de Playwright: 102 pruebas, 102 pasan, 0 fallan y 0 flaky, en 1,7 min. Fuente: `e2e/playwright-report/index.html`, corrida local completa de `npm run e2e` del 12 de diciembre de 2026.*

### 5.5 Estrés con JMeter

Las corridas se hicieron el 12 de diciembre de 2026 contra el back local (`NODE_ENV=production`, rate limit apagado) y PostgreSQL 16 en Docker. JMeter, el back y la base compartían la misma máquina (Windows 11, AMD Ryzen 5 7535HS con 12 hilos lógicos, 15,3 GB de RAM), por lo que los números son una cota inferior de lo que daría un servidor dedicado.

*Tabla 7. Resumen por perfil (fuente: `docs/resultados-estres-jmeter.md`, sección 1).*

| Perfil | Hilos (máx.) | Muestras | Throughput | Media | p95 | Error % | 5xx | Veredicto |
|---|---|---|---|---|---|---|---|---|
| Carga (antes de corregir CP-ACC-13) | 56 + 20 de carrera | 26 042 | 85,07 req/s | 109 ms | 302 ms | 0,01 % | 3 | No aprobado |
| Carga (después) | 56 + 20 de carrera | 26 048 | 85,07 req/s | 109 ms | 311 ms | 0 % | 0 | Aprobado |
| Estrés 100 hilos (pool 30) | 106 | 18 281 | 144,46 req/s | 615 ms | 1 613 ms | 0,25 % | 0 | Aprobado |
| Estrés 200 hilos (pool 30) | 206 | 25 936 | 204,71 req/s | 841 ms | 2 245 ms | 9,34 % | 0 | Punto de quiebre |
| Estrés 300 hilos (pool 30) | 306 | 29 581 | 233,40 req/s | 1 096 ms | 2 447 ms | 26,06 % | 0 | No aprobado |
| Estrés 400 hilos | — | — | — | — | — | — | — | Interrumpido por falta de memoria |
| Pico 20 → 300 → 20 (pool 30) | 300 | 7 656 | 31,71 req/s | 2 381 ms | 19 780 ms | 14,93 % | 0 | No aprobado |

**Defecto encontrado con la carga (CP-ACC-13).** En la carga inicial, 3 de 20 entradas simultáneas del mismo cliente respondieron 500. El servicio comprobaba si existía una entrada abierta y luego insertaba. Entre ambos pasos otra petición podía insertar, y el índice único parcial de la base rechazaba la segunda entrada con el código `23505`, que no se traducía. Se corrigió con TDD: primero dos pruebas en rojo en `tests/acceso/acceso.servicio.test.js` y después un `try/catch` que convierte el `23505` en un 409. Resultado posterior: 1 respuesta 201, 19 respuestas 409 y ningún 500.

**Estrés.** El punto de quiebre (primer escalón con error superior al 5 % o p95 superior a 2 000 ms) quedó en **200 hilos**. Se agregó la variable `DB_POOL_MAX` (con su prueba de 10 casos) para ampliar el pool de conexiones. Con el pool en 30, el escalón de 100 hilos bajó su error de 1,86 % a 0,25 % y su p95 de 1 888 ms a 1 613 ms. El escalón de **400 hilos no se pudo medir**: el sistema operativo se quedó sin memoria y detuvo los procesos a los 49 s aproximadamente. En ningún escalón hubo respuestas 5xx; casi todos los errores fueron respuestas correctas pero lentas (más de 2 s).

**Pico (no aprobado).** A los 60 s llegaron 280 hilos en 5 s, y cada uno iniciaba sesión. Durante el pico el error fue del **91,87 %**, contra un criterio de 5 % como máximo. La causa es que cada login ejecuta bcrypt (costo 10, unos 64 ms de CPU con `bcryptjs`) en el **único hilo** del event loop de Node, así que 280 logins suman unos 18 s de CPU en serie. Hubo 185 conexiones rechazadas y 27 que agotaron el tiempo de 30 s. Aun así, no hubo ningún 5xx ni datos inconsistentes, y el sistema se recuperó solo: en el tramo final el p95 volvió a 8 ms. No se corrigió en esta fase porque requiere decisiones de diseño (ver la sección 7).

![Figura 8. Dashboard HTML de JMeter, perfil de carga](img/jmeter-carga.png)

*Figura 8. Dashboard HTML de JMeter del perfil de carga: APDEX total 0,997 y 100 % de peticiones correctas. Fuente: `pruebas/jmeter/reportes/carga/index.html`, corrida del 12 de diciembre de 2026.*

![Figura 9. Dashboard HTML de JMeter, estrés con 200 hilos](img/jmeter-estres.png)

*Figura 9. Dashboard HTML de JMeter del escalón de estrés de 200 hilos (punto de quiebre): APDEX total 0,540 y 9,34 % de peticiones fallidas. Fuente: `pruebas/jmeter/reportes/estres-200/index.html`, corrida del 12 de diciembre de 2026.*

### 5.6 Seguridad con OWASP ZAP

El plan de ZAP 2.17.0 (Automation Framework) importa la definición OpenAPI (25 operaciones) y ejecuta spider, escaneo pasivo y escaneo activo con un JWT obtenido de un login real. El token entra solo por variables de entorno y nunca se escribe en un archivo. Un segundo plan repite las 25 operaciones sin token.

*Tabla 8. Hallazgos de ZAP antes y después (fuente: `docs/resultados-seguridad-zap.md`, sección 1).*

| Alerta | Riesgo (confianza) | Antes | Después | Veredicto |
|---|---|---|---|---|
| Path Traversal en `POST /api/membresias` | Alto (baja) | 1 | 1 | Falso positivo |
| Timestamp Disclosure - Unix | Bajo (baja) | 1 | 2 | Falso positivo |
| Authentication Request Identified | Informativa | 1 | 1 | Informativa |
| User Agent Fuzzer | Informativa | 3 | 3 | Informativa |
| Error 500 con texto que contiene el carácter NUL (`\u0000`), visto en el log del back | — | 1 × 500 | 0 | Real, corregido |
| Plan sin token: 25 operaciones | — | 0 desvíos | 0 desvíos | Cumple: 23 → 401 y `/health*` → 200 |

**Error 500 real.** Durante el escaneo activo, un texto con el carácter NUL llegó a PostgreSQL, que lo rechazó con el código `22021`, y el manejador de errores respondió 500. Se corrigió con TDD: primero una prueba en rojo en `tests/seguridad/limites.test.js` (CP-SEG-ZAP-01) y después la traducción del código `22021` a 400 con el mensaje «Un texto contiene caracteres no permitidos». En el escaneo posterior el log del back quedó sin errores.

**Falsos positivos.** El *Path Traversal* se debe a que cada `POST` crea una membresía distinta o responde 409, así que las dos respuestas que ZAP compara difieren por otro motivo. El back no usa ningún dato de entrada para leer archivos, y el parámetro se guarda con una consulta parametrizada. El *Timestamp Disclosure* es la cédula de ejemplo `1710034065` de `openapi.json`, que ZAP interpreta como una fecha Unix. Ambos se dejaron visibles en el reporte y se justificaron por escrito.

**Autenticación.** Sin token, las 23 rutas protegidas respondieron 401 y solo `/health` y `/health/db` respondieron 200. Las cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) están presentes y `X-Powered-By` no aparece. No hubo alertas reales altas ni medias.

![Figura 10. Reporte HTML de OWASP ZAP (después de la corrección)](img/zap-reporte.png)

*Figura 10. Reporte HTML de OWASP ZAP 2.17.0 del escaneo posterior a la corrección. La alerta «High» es el Path Traversal, justificado como falso positivo; el título muestra `${ZAP_FASE}` literal porque la plantilla del reporte no expande esa variable. Fuente: `pruebas/zap/reportes/zap-despues.html`, generado el 12 de diciembre de 2026.*

### 5.7 SonarQube

El análisis incluye `src` (back) y `frontend/src` (front), con los dos informes `lcov`. El informe del front se genera con `projectRoot: ".."` para que sus rutas empiecen con `frontend/src`. No se agregó ninguna exclusión de cobertura nueva. El primer análisis con el front dio 12 *code smells*: 11 de la regla `Web:S6819`, corregidos con TDD, y uno de cada una de las reglas `typescript:S5976` y `Web:S6822`, que solo se corregían editando pruebas existentes (excepciones EX-1 y EX-2, sección 5.9).

*Tabla 9. Métricas de SonarQube al 12 de diciembre de 2026 (fuente: `docs/guia-replica.md`, fase 7, punto 5).*

| Métrica | Valor |
|---|---|
| Quality Gate (Sonar way) | OK |
| Cobertura total | 98,7 % (back 97,6 %, front 100 %) |
| Bugs | 0 (calificación A) |
| Vulnerabilidades | 0 (calificación A) |
| Security hotspots | 0 |
| Code smells | 0 (12 en el primer análisis) |
| Duplicación | 0,5 % |

![Figura 11. Quality Gate de SonarQube](img/sonar-quality-gate.png)

*Figura 11. Quality Gate de SonarQube en «Passed» (Overall Code: 0 issues, cobertura 98,7 %, duplicación 0,5 %). El aviso del panel es «Missing blame information», por archivos todavía sin commit en el momento del análisis. Fuente: http://localhost:9000/dashboard?id=Gimnasio_PruebasSoftware, análisis del 12 de diciembre de 2026.*

![Figura 12. Cobertura en SonarQube](img/sonar-cobertura.png)

*Figura 12. Cobertura en SonarQube por carpeta: `frontend/src` 100 % y `src` 97,6 %, total 98,7 %. Fuente: SonarQube, vista Measures → Coverage en árbol, análisis del 12 de diciembre de 2026.*

### 5.8 Integración continua con GitHub Actions

El flujo `.github/workflows/ci.yml` tiene tres jobs en `ubuntu-latest` con Node 24:

*Tabla 10. Jobs del CI.*

| Job | Pasos | Falla si |
|---|---|---|
| `back` | `npm ci`, `npm run lint`, Jest con `TZ=America/Guayaquil`, `npm run test:cov` con `TZ=UTC`, artefacto de cobertura | Hay errores de lint, falla una prueba o la cobertura baja del 90 % |
| `front` | `npm ci`, `ng lint`, Vitest con cobertura, `ng build`, artefacto de cobertura | Lo mismo en el front, o falla el build |
| `e2e` (después de los dos anteriores) | PostgreSQL 16 como *service container*, esquema y migraciones, semilla del administrador, Chromium y Firefox, API y front en segundo plano, `npm run e2e`, artefacto `reporte-playwright` siempre | Falla una prueba E2E o quedan datos de prueba |

Los secretos (`E2E_POSTGRES_PASSWORD`, `E2E_ADMIN_PASSWORD`) se guardan en GitHub, y el `JWT_SECRET` se genera al azar en cada ejecución. JMeter y ZAP no se incluyen en el CI: tardan entre 5 y 20 minutos por perfil, sus números solo valen en una máquina estable, y el escaneo activo ataca la API a propósito.

*Tabla 11. Primeras corridas reales en GitHub (fuente: `gh run list`, flujo `ci.yml`).*

| Corrida | Commit | Resultado | Causa |
|---|---|---|---|
| #37 | `03e7149` | Falla en `back` (lint); `e2e` omitido | `Cannot find module 'typescript-eslint'` |
| #38 | `b6eba2c` | Falla en `e2e`: 101 pruebas pasan y 1 falla | CP-ACC-07 en Firefox: «No hay membresías en el catálogo» |
| #39 | `5316517` | `back`, `front` y `e2e` en verde | — |

**Primer problema: el lint del back entraba en `frontend/`.** ESLint 10 usa la configuración más cercana a cada archivo. Al recorrer `frontend/`, cargaba su `eslint.config.js`, que necesita `typescript-eslint`, instalado solo en `frontend/node_modules`. En el equipo local la carpeta existía y el error no aparecía. En el job `back`, que solo instala la raíz, sí. Se reprodujo en local renombrando esa carpeta y se corrigió con *ignores* globales (`frontend/**`, `e2e/**`, `pruebas/**`). El front se revisa con `ng lint` en su propio job.

**Segundo problema: una dependencia de datos (EX-4).** La prueba CP-ACC-07 «sin pagos» creaba un cliente pero ninguna membresía. Sin membresías, el formulario de pagos muestra un aviso en lugar del selector, y la aserción no encontraba la opción. En local pasaba siempre: 10 de 10 repeticiones en Firefox, también con la CPU cargada, porque la base local conservaba una membresía sobrante de corridas anteriores. En el CI la base empieza vacía, y el resultado dependía de si otra prueba en paralelo tenía una membresía viva en ese momento. El snapshot del artefacto `reporte-playwright` lo mostró. La corrección fue que la prueba creara su propia membresía.

**Lección.** Una base de datos local con restos de ejecuciones anteriores puede ocultar dependencias de datos. La base vacía del CI descubrió que una prueba no era autónoma. Cada prueba debe crear todo lo que necesita, y el entorno local debe parecerse al del CI.

![Figura 13. Corrida #39 de GitHub Actions en verde](img/github-actions.png)

*Figura 13. Corrida #39 de GitHub Actions en verde: jobs back (22 s), front (30 s) y e2e (3 min 27 s), duración total 4 min 2 s. Fuente: https://github.com/xMaycol08/Gimnasio_PruebasSoftware/actions/runs/49042201691 (página pública), capturada el 12 de diciembre de 2026.*

### 5.9 Excepciones documentadas EX-1 a EX-4

La regla de la F7 era agregar pruebas sin modificar las existentes. Cuatro cambios a pruebas existentes se hicieron como excepciones, autorizadas de forma expresa por el estudiante responsable ([ASIGNAR: integrante]) y sin cambiar lo que cada prueba verifica (plan, sección 8.3).

*Tabla 12. Excepciones a la regla «no editar pruebas existentes».*

| # | Archivo | Motivo | Cambio | Qué sigue verificando |
|---|---|---|---|---|
| EX-1 | `frontend/src/app/core/http/mensaje-error.spec.ts` | SonarQube `typescript:S5976`: 4 pruebas con la misma forma | Los 4 casos sin cuerpo (429, 413, 0 y 418) pasan a un solo `it.each` | Los mismos 4 estados con los mismos mensajes |
| EX-2 | `frontend/src/app/layout/shell/shell.spec.ts` y `shell.html` | SonarQube `Web:S6822`: `role="status"` redundante en `<output>` | La aserción comprueba `tagName === 'OUTPUT'`; se quita el atributo sobrante | Que el mensaje de éxito se anuncia como estado, y su texto |
| EX-3 | `e2e/tests/02-flujo-completo.spec.ts` (paso 7b) | El rodeo «hasta = mañana» existía por el bug de hora, ya corregido | La asistencia se consulta con `desde = hasta = hoy` | Una visita cerrada del cliente en la asistencia de hoy |
| EX-4 | `e2e/tests/05-flujo-errores.spec.ts` (CP-ACC-07 «sin pagos») | Dependía de una membresía preexistente; falló en el CI con la base vacía | Se crea la membresía con `escenario.membresia()` | El 422 y que el enlace abre el formulario de pago con el cliente preseleccionado |

### 5.10 Trazabilidad

La matriz [`matriz-trazabilidad.md`](matriz-trazabilidad.md) relaciona cada requisito con sus casos, la herramienta, el archivo de prueba y su estado. Contiene 50 requisitos (30 funcionales y 20 no funcionales), y ningún caso quedó en estado «Pendiente» al cerrar la F7. El plan cubre los 26 endpoints con al menos un caso válido y uno erróneo (sección 9 del plan).

*Tabla 13. Casos de prueba del plan por módulo (fuente: `docs/plan-pruebas-parcial-2.md`, sección 3).*

| Módulo | Prefijo | Casos |
|---|---|---|
| Sistema | CP-SYS | 11 |
| Autenticación | CP-AUTH | 18 |
| Clientes | CP-CLI | 23 |
| Membresías | CP-MEM | 15 |
| Pagos | CP-PAG | 15 |
| Accesos | CP-ACC | 15 |
| Reportes | CP-REP | 9 |
| **Total** | | **106** |

*Tabla 14. Criterios de aceptación del parcial (plan, sección 1.3).*

| # | Criterio | Estado |
|---|---|---|
| CA-1 | Cobertura del back ≥ 90 % en las cuatro métricas | Cumple (98,09 / 96,68 / 97,90 / 98,04 %) |
| CA-2 | Cobertura del front ≥ 90 % en las cuatro métricas | Cumple (100 %) |
| CA-3 | 0 pruebas fallidas en Jest, Vitest y Playwright | Cumple (537, 455 y 102) |
| CA-4 | Quality Gate de SonarQube en OK | Cumple (0 issues, duplicación 0,5 %) |
| CA-5 | Lint del back y del front sin errores | Cumple |
| CA-6 | JMeter: carga con 0 % de error y p95 en umbral | Cumple (0 %, p95 311 ms) |
| CA-7 | ZAP: 0 alertas High y 0 Medium reales en el re-escaneo | Cumple (el Path Traversal es un falso positivo justificado) |
| CA-8 | Cada endpoint con caso válido, erróneo y fila en la matriz | Cumple (26 de 26) |

## 6. Conclusiones

1. Se superó el umbral del 90 % en los dos lados: el back llegó a 98,09 % de sentencias y 96,68 % de ramas con 537 pruebas, y el front a 100 % en las cuatro métricas con 455 pruebas. La cobertura se mantuvo alta mientras el número de pruebas del back creció de 359 a 537.
2. Las pruebas no funcionales encontraron defectos que las funcionales no veían: JMeter detectó una carrera que producía 3 respuestas 500 en 20 entradas simultáneas, y ZAP detectó un 500 provocado por el carácter NUL. Ambos se corrigieron con TDD y su verificación posterior dio 0 respuestas 5xx.
3. El sistema soporta la carga prevista (85,07 req/s con p95 de 311 ms y 0 % de error) y se satura en 200 hilos concurrentes. Ante un pico de 280 logins simultáneos falla en el 91,87 % de las peticiones, aunque sin perder consistencia y recuperándose de inmediato. El límite proviene de ejecutar bcrypt en el único hilo de Node.
4. La integración continua aportó información que el entorno local ocultaba: en dos de sus tres primeras corridas detectó una dependencia de una carpeta instalada solo en local y una dependencia de datos que en local pasaba 10 de 10 veces.
5. La trazabilidad completa (106 casos, 50 requisitos, 26 endpoints con caso válido y erróneo) y el Quality Gate en OK con 0 issues permiten afirmar que los ocho criterios de aceptación del plan se cumplieron.

## 7. Recomendaciones

1. **Pool de conexiones en producción.** `DB_POOL_MAX` queda en 10 por defecto. En producción conviene fijarlo según el límite de conexiones del *pooler* de Supabase para el plan contratado ([PENDIENTE: límite de conexiones del plan de Supabase del proyecto, en el panel de Supabase → Database → Connection pooling]).
2. **Picos de inicio de sesión.** Mantener `RATE_LIMIT_ENABLED=true` en producción, para que el limitador responda 429 ante una avalancha en lugar de encolarla. A mediano plazo, evaluar `bcrypt` nativo o un *worker* para sacar el hash del event loop, y escalar horizontalmente con varias instancias de Node. No se recomienda bajar el costo de bcrypt sin una decisión explícita del equipo.
3. **Base local limpia.** Eliminar la membresía sobrante de la base local de desarrollo, o recrear el volumen, para que el entorno local se parezca al del CI y aparezcan antes las dependencias de datos como la de EX-4.
4. **Lint de `pruebas/`.** Al excluir `pruebas/**` del lint del back, quedaron sin revisar cuatro scripts de JMeter y ZAP. Conviene volver a incluir `pruebas/**/scripts/*.js` en el lint de la raíz.
5. **Rotación de secretos.** Al cerrar el parcial, revocar el token de SonarQube y rotar las contraseñas del administrador y de la base local, el `JWT_SECRET` y los secretos de GitHub (`E2E_POSTGRES_PASSWORD`, `E2E_ADMIN_PASSWORD`).
6. **Paginación.** Los listados de clientes, pagos y accesos devuelven todas las filas. Paginar esos endpoints reduciría el costo de serialización observado en el estrés.

## 8. Limitaciones conocidas

- **Perfil de pico no aprobado.** El error durante la ráfaga fue del 91,87 %, contra un máximo de 5 %. Queda documentado como riesgo con su recomendación.
- **Escalón de 400 hilos no medido.** La memoria del equipo se agotó a los 49 s. El punto de quiebre ya estaba en 200 hilos, así que no se repitió.
- **Una sola máquina.** JMeter, Node y PostgreSQL compartieron la CPU y la memoria, así que las cifras de rendimiento son una cota inferior.
- **Escaneo de ZAP solo sobre la API.** El front se cubre con E2E; su CSP depende del hosting. El escaneo activo se limitó a 1 minuto por regla para cuidar la memoria del equipo.
- **pg-mem no reproduce todos los códigos de PostgreSQL.** Por ejemplo, la violación de clave foránea llega sin el código `23503`. Se compensa con un adaptador en las pruebas de integración y con los E2E contra PostgreSQL real.
- **Archivo de datos versionado.** `pruebas/jmeter/datos/clientes.csv` ocupa unos 990 KB y está versionado en el repositorio.
- **Sin despliegue del front.** El front se probó en local y en el CI, no en un entorno publicado.
- **README desactualizado.** El README de la raíz todavía describe el alcance del primer parcial («solo back-end», cobertura ≥ 70 %).

## Bibliografía

Apache Software Foundation. (s. f.). *Apache JMeter user's manual*. Recuperado el 12 de diciembre de 2026, de https://jmeter.apache.org/usermanual/index.html

Beck, K. (2002). *Test-driven development: By example*. Addison-Wesley.

Cohn, M. (2009). *Succeeding with agile: Software development using Scrum*. Addison-Wesley.

GitHub. (s. f.). *GitHub Actions documentation*. Recuperado el 12 de diciembre de 2026, de https://docs.github.com/en/actions

Google. (s. f.). *Angular documentation*. Recuperado el 12 de diciembre de 2026, de https://angular.dev

Jest. (s. f.). *Jest documentation: Getting started*. Recuperado el 12 de diciembre de 2026, de https://jestjs.io/docs/getting-started

Jones, M., Bradley, J., y Sakimura, N. (2015). *JSON Web Token (JWT)* (RFC 7519). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc7519

Microsoft. (s. f.). *Playwright documentation*. Recuperado el 12 de diciembre de 2026, de https://playwright.dev/docs/intro

OWASP Foundation. (2021). *OWASP Top 10:2021*. Recuperado el 12 de diciembre de 2026, de https://owasp.org/Top10/

SonarSource. (s. f.). *SonarQube Community Build documentation*. Recuperado el 12 de diciembre de 2026, de https://docs.sonarsource.com/sonarqube-community-build/

Vitest. (s. f.). *Vitest guide*. Recuperado el 12 de diciembre de 2026, de https://vitest.dev/guide/

ZAP. (s. f.). *ZAP documentation: Automation Framework*. Recuperado el 12 de diciembre de 2026, de https://www.zaproxy.org/docs/automate/automation-framework/

## Anexos

### Anexo A. Comandos de réplica

El paso a paso completo, con requisitos, variables de entorno y problemas frecuentes, está en [`guia-replica.md`](guia-replica.md). Los comandos principales (PowerShell, desde la raíz del repositorio):

```powershell
docker compose up -d postgres                     # PostgreSQL 16 (puerto 5433)
npm run seed:admin                                # administrador (lee ADMIN_EMAIL y ADMIN_PASSWORD del .env)
npm run dev                                       # API en http://localhost:3000
cd frontend; npm start                            # front en http://localhost:4200 (otra terminal)
npm run lint; npm run test:cov                    # lint y Jest con cobertura (back)
cd frontend; npm run lint; npm run test:cov       # ng lint y Vitest con cobertura (front)
npm run e2e                                       # Playwright en Chromium y Firefox
npm run e2e:reporte                               # reporte HTML de Playwright
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil carga
.\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase despues
sonar-scanner "-Dsonar.host.url=http://localhost:9000"   # con $env:SONAR_TOKEN definido
```

### Anexo B. Documentos de respaldo

- [`plan-pruebas-parcial-2.md`](plan-pruebas-parcial-2.md): plan, casos, criterios y excepciones.
- [`matriz-trazabilidad.md`](matriz-trazabilidad.md): requisito → caso → herramienta → archivo → estado.
- [`estrategia-tdd-front.md`](estrategia-tdd-front.md): ciclo TDD y patrón AAA en el front.
- [`resultados-estres-jmeter.md`](resultados-estres-jmeter.md): resultados completos de JMeter.
- [`resultados-seguridad-zap.md`](resultados-seguridad-zap.md): resultados completos de ZAP.
- [`correccion-parcial-1.md`](correccion-parcial-1.md): corrección del primer parcial.
- [`guia-exposicion.md`](guia-exposicion.md): guion de la exposición.
