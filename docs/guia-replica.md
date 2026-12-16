# Guía de réplica: segundo parcial

Paso a paso para repetir, verificar y exponer el trabajo del segundo parcial en otro equipo. Los comandos son de **PowerShell** (Windows) y se ejecutan desde la raíz del repositorio salvo que se indique otra cosa.

> **Secretos:** esta guía nunca muestra valores reales. Donde aparece `***`, va un valor que solo existe en tu `.env` local, que no se sube a Git.

Fases (numeración de la hoja de ruta del plan, sección 7): [F2 (back)](#fase-2-back-end-con-jwt-seguridad-y-postgresql-en-docker) · [F3 (front: clientes y membresías)](#fase-3-front-end-angular-con-vitest-tdd) · [F4 (front: pagos, accesos y reportes)](#fase-4-front-end-pagos-accesos-y-reportes) · [F5 (E2E con Playwright)](#fase-5-pruebas-e2e-con-playwright-chromium-y-firefox) · [F6 (JMeter y OWASP ZAP)](#fase-6-estrés-con-jmeter-y-seguridad-con-owasp-zap) · [F7 (bug de hora, cobertura, SonarQube y CI)](#fase-7-bug-de-hora-cobertura-9090-sonarqube-y-ci) · [F8](#fase-8-informe-final)

Documentos relacionados: [`plan-pruebas-parcial-2.md`](plan-pruebas-parcial-2.md) · [`matriz-trazabilidad.md`](matriz-trazabilidad.md) · [`estrategia-tdd-front.md`](estrategia-tdd-front.md) · [`informe-parcial-2.md`](informe-parcial-2.md) · [`guia-exposicion.md`](guia-exposicion.md)

---

## Fase 2: back-end con JWT, seguridad y PostgreSQL en Docker

### 1. Requisitos previos

| Herramienta | Versión probada | Para qué |
|---|---|---|
| Node.js | 24.22.2 (mínimo 20) | API, pruebas y scripts |
| npm | el que trae Node | dependencias |
| Docker Desktop | con `docker compose` v2 | PostgreSQL 16 local |
| Git | cualquiera reciente | clonar el repositorio |
| Postman | de escritorio | probar los endpoints a mano |
| `curl.exe` | viene con Windows 10/11 | probar el login desde la terminal |

En PowerShell, `curl` es un alias de `Invoke-WebRequest`. Escribe siempre **`curl.exe`**.

### 2. Clonar e instalar

```powershell
git clone https://github.com/xMaycol08/Gimnasio_PruebasSoftware.git
cd Gimnasio_PruebasSoftware
git switch feat/parcial-2
npm ci
```

Dependencias nuevas de esta fase: `jsonwebtoken`, `bcryptjs`, `helmet`, `cors` y `express-rate-limit`.

### 3. Variables de entorno

```powershell
Copy-Item .env.example .env
notepad .env
```

Cambia **todos** los valores de ejemplo. Para generar valores aleatorios:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"   # POSTGRES_PASSWORD
```

| Variable | Ejemplo (falso) | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto de la API |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `gimnasio` / `***` / `gimnasio` | Credenciales del Postgres de Docker |
| `POSTGRES_PORT` | `5433` | Puerto del host (5433 para no chocar con otro Postgres) |
| `DATABASE_URL` | `postgresql://gimnasio:***@localhost:5433/gimnasio` | Debe repetir los mismos valores de arriba |
| `DB_SSL` | `false` | `false` con Docker, `true` con un servidor remoto que exija TLS (como el Supabase del primer parcial) |
| `JWT_SECRET` | `***` (64 caracteres hex) | Mínimo 32 caracteres; sin él la API no arranca |
| `JWT_EXPIRES_IN` | `1h` | Duración del token |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@gimnasio.local` / `***` | Único administrador (contraseña de 8 a 72 caracteres) |
| `CORS_ORIGIN` | `http://localhost:4200` | Origen del front; nunca `*` |
| `BODY_LIMIT` | `10kb` | Tamaño máximo del cuerpo JSON |
| `RATE_LIMIT_ENABLED` | `true` | `false` solo para JMeter |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | `60000` / `300` | Límite general en `/api` por IP |
| `RATE_LIMIT_LOGIN_WINDOW_MS` / `RATE_LIMIT_LOGIN_MAX` | `60000` / `10` | Intentos de login **fallidos** por IP |

Comprueba que `.env` está ignorado por Git: `git check-ignore -v .env` debe mostrar la regla de `.gitignore`.

### 4. Levantar PostgreSQL en Docker

```powershell
docker compose up -d postgres        # o: npm run db:up
docker compose ps                    # STATUS debe decir "healthy"
```

La primera vez (volumen vacío) Docker carga solo, en este orden:
1. `database/schema.sql` (cliente, membresia, pago, acceso)
2. `database/migraciones/001-integridad.sql` (CHECK e índices únicos, incluido "una sola entrada abierta por cliente")
3. `database/migraciones/002-usuario-admin.sql` (tabla `usuario` para el login)

Verifica las tablas:

```powershell
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"'
npm run db:check                     # "Tablas encontradas: cliente, membresia, pago, acceso, usuario"
```

> Solo se toca el contenedor `gimnasio_postgres`. Los contenedores de SonarQube (`sonarqube`, `sonarqube_db`) no se detienen ni se reinician.

Comandos útiles:

| Acción | Comando |
|---|---|
| Detener (conserva los datos) | `docker compose down` (o `npm run db:down`) |
| Borrar todo y volver a cargar el esquema | `docker compose down -v` y luego `docker compose up -d postgres` |
| Ver logs | `docker compose logs postgres` |

### 5. Sembrar el administrador

```powershell
npm run seed:admin
# Administrador admin@gimnasio.local: creado
npm run seed:admin
# Administrador admin@gimnasio.local: sin-cambios   ← es idempotente
```

Si cambias `ADMIN_PASSWORD` en el `.env` y lo vuelves a ejecutar, responde `actualizado`. En la tabla solo queda el **hash bcrypt** (empieza con `$2b$10$`), nunca la contraseña:

```powershell
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT email, rol, left(password_hash, 7) FROM usuario"'
```

### 6. Arrancar el back

```powershell
npm run dev                          # contra la base del .env (Docker)
# o, sin Docker:
npm run start:memoria                # pg-mem en memoria, siembra el admin solo al arrancar
```

Si el puerto 3000 está ocupado:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen | Select-Object OwningProcess
$env:PORT = 3001; npm run dev
```

### 7. Probar el login con `curl.exe`

El cuerpo JSON se escribe en un archivo temporal fuera del repositorio para no pelear con las comillas de PowerShell:

```powershell
$login = Join-Path $env:TEMP 'login-gimnasio.json'
@{ email = 'admin@gimnasio.local'; password = Read-Host 'Contraseña del admin' } |
  ConvertTo-Json | Set-Content -Encoding utf8 $login

# 1) Login correcto → 200 { token, expiresIn: 3600 }
$respuesta = curl.exe -s -X POST http://localhost:3000/api/auth/login `
  -H "Content-Type: application/json" --data "@$login" | ConvertFrom-Json
$token = $respuesta.token
$respuesta.expiresIn                                   # 3600
Remove-Item $login

# 2) Sin token → 401 {"error":"Se requiere autenticación"}
curl.exe -i http://localhost:3000/api/clientes

# 3) Con token → 200
curl.exe -i http://localhost:3000/api/clientes -H "Authorization: Bearer $token"

# 4) Token manipulado → 401 {"error":"Token inválido o expirado"}
curl.exe -i http://localhost:3000/api/clientes -H "Authorization: Bearer ${token}x"

# 5) Clave incorrecta → 401 {"error":"Credenciales inválidas"} (el mismo mensaje si el usuario no existe)
'{"email":"admin@gimnasio.local","password":"clave-incorrecta-1"}' | Set-Content $login
curl.exe -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" --data "@$login"

# 6) Más de 10 intentos fallidos en un minuto → 429 con Retry-After
1..11 | ForEach-Object { curl.exe -s -o NUL -w "%{http_code} " -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" --data "@$login" }
Remove-Item $login

# 7) Cabeceras de seguridad: sin X-Powered-By, con nosniff y CSP
curl.exe -I http://localhost:3000/health

# 8) CORS: el front sí, otro origen no
curl.exe -i -X OPTIONS http://localhost:3000/api/clientes -H "Origin: http://localhost:4200" -H "Access-Control-Request-Method: GET"
curl.exe -i http://localhost:3000/health -H "Origin: http://evil.example"   # sin Access-Control-Allow-Origin

# 9) Id fuera del rango de INTEGER → 400 (antes 500)
curl.exe -i http://localhost:3000/api/clientes/99999999999 -H "Authorization: Bearer $token"
```

### 8. Probar con Postman

1. *Import*: las 7 colecciones de `docs/postman/` y el entorno `gimnasio.postman_environment.json`.
2. Selecciona el entorno **Gimnasio - Local** y completa en la columna **Current value** (no en *Initial value*, para que no se sincronice): `adminEmail` y `adminPassword`. Si la API no está en el puerto 3000, cambia `baseUrl`.
3. Ejecuta primero **00 - Base (health y login)**: prueba el login correcto (guarda `token`), la clave incorrecta, el usuario inexistente, los datos inválidos, sin token y el token manipulado.
4. El resto de colecciones heredan `Authorization: Bearer {{token}}` de la colección y, si no hay token vigente, hacen login solas en un *pre-request script*. Se pueden ejecutar en cualquier orden con el *Collection Runner*.

### 9. Lint, pruebas, cobertura y newman

```powershell
npm run lint                         # ESLint: 0 errores
npm test                             # Jest
npm run test:cov                     # Jest con cobertura: falla si alguna métrica baja de 90 %
start coverage\lcov-report\index.html

# Newman: levantar la API en memoria en otra terminal y correr las 7 colecciones dos veces
npm run start:memoria
npm run test:postman -- --rondas 2   # termina con "7 colecciones x 2 ronda(s) sin fallos"
# otra URL: npm run test:postman -- --rondas 2 --url http://localhost:3002
```

`scripts/newman.js` lee `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env` y los pone en un entorno temporal (carpeta temporal del sistema) que se borra al terminar: no quedan en el repositorio ni en la consola. Usa `npx --yes newman@6`, así que no hace falta instalar newman.

Resultados de referencia (2026-12-12):

| Verificación | Resultado |
|---|---|
| `npm run lint` | 0 errores |
| `npm run test:cov` | 56 suites, ver el resumen de la fase en el plan; ≥ 90 % en las 4 métricas |
| newman, 2 rondas | 7 colecciones × 2, 0 fallos (176 aserciones por ronda) |
| Back contra Docker | login 200 con token, 401 sin token, cabeceras y CORS correctos |

### 10. Qué mostrar en la exposición de la fase 2

1. **Docker**: `docker compose ps` (healthy) y `\dt` con las 5 tablas. Explicar por qué el puerto es 5433 y por qué las pruebas usan una base local y no una remota.
2. **`.env` fuera de Git**: `git check-ignore -v .env` y `.env.example` con valores falsos.
3. **Semilla**: `npm run seed:admin` dos veces (`creado` y `sin-cambios`) y la tabla con el hash bcrypt.
4. **Login**: los pasos 1 a 6 de la sección 7 (200, 401 sin token, 200 con token, 401 manipulado, mismo 401 para clave mala y usuario inexistente, 429).
5. **Endurecimiento**: los pasos 7 a 9 (cabeceras, CORS, 400 en lugar de 500) y su relación con los hallazgos de ZAP en P2 (sección 6.6 del plan).
6. **TDD**: un archivo de `tests/auth/` con el patrón Arrange-Act-Assert y el `jest.config.js` con `setupFiles` (JWT_SECRET aleatorio por ejecución, sin secretos en el repo).
7. **Cobertura**: `npm run test:cov` con las 4 métricas ≥ 90 % y el reporte HTML.
8. **Postman/newman**: la colección 00-base en Postman y `npm run test:postman -- --rondas 2` con 0 fallos.
9. **Trazabilidad**: casos CP-AUTH y CP-SYS marcados como *Existe* en la matriz.

### 11. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `Falta la variable de entorno JWT_SECRET` al arrancar | Falta en `.env` o tiene menos de 32 caracteres |
| `The server does not support SSL connections` | `DB_SSL=true` con Docker: poner `DB_SSL=false` |
| `EADDRINUSE :::3000` | Otro proceso usa el puerto (sección 6) |
| `port is already allocated` en Docker | Cambiar `POSTGRES_PORT` y el puerto de `DATABASE_URL` |
| El esquema no se cargó | Los scripts de inicio solo corren con el volumen vacío: `docker compose down -v` y volver a levantar |
| 429 en Postman o newman | Se superó el límite; esperar el tiempo de `Retry-After` o subir `RATE_LIMIT_MAX` |
| newman: `Define adminEmail y adminPassword` | Faltan `ADMIN_EMAIL`/`ADMIN_PASSWORD` en `.env` (o en el entorno de Postman) |

---

## Fase 3: front-end Angular con Vitest (TDD)

Login JWT, layout, clientes y membresías en `frontend/`, conectado a la API real. Al cerrar esta fase, pagos, accesos y reportes aparecían en el menú como *Próximamente*; se habilitaron en la [fase 4](#fase-4-front-end-pagos-accesos-y-reportes).

### 1. Requisitos

| Herramienta | Versión probada | Para qué |
|---|---|---|
| Node.js / npm | 24.22.2 / 11.19.1 (Angular 22 pide Node ≥ 20.19) | compilar y probar el front |
| Angular CLI | 22.3.1 (local en `frontend/node_modules`, no hace falta instalarlo global) | `ng serve`, `ng test`, `ng build` |
| Vitest | 5.1.2 + `@vitest/coverage-v8` 5.1.2, entorno jsdom | pruebas unitarias y cobertura |
| Back de la fase 2 | PostgreSQL en Docker (5433) + API en el puerto 3000 | datos reales |

Dependencias del front (solo en `frontend/package.json`): las de Angular 22, `rxjs`, `vitest`, `jsdom` y `@vitest/coverage-v8`. Sin librerías de UI: CSS propio con variables en `frontend/src/styles.css`.

### 2. Instalar

```powershell
cd frontend
npm ci
```

`frontend/node_modules`, `frontend/dist`, `frontend/.angular` y `frontend/coverage` están en `.gitignore`, en los `ignores` de `eslint.config.js` y en `sonar.exclusions`.

### 3. URL de la API

`frontend/src/environments/environment.development.ts` (usado por `ng serve`) y `environment.ts` (build de producción) apuntan a `http://localhost:3000/api`. Si el back corre en otro puerto, cambia `apiUrl` ahí **y** recuerda que el back solo acepta el origen `http://localhost:4200` (`CORS_ORIGIN`), así que el front debe servirse en ese puerto.

### 4. Arrancar back y front para verlo en el navegador

Terminal 1 (raíz del repo):

```powershell
docker compose up -d postgres        # si no está "healthy"
npm run seed:admin                   # lee ADMIN_EMAIL y ADMIN_PASSWORD del .env
npm run dev                          # API en http://localhost:3000
```

Terminal 2:

```powershell
cd frontend
npm start                            # ng serve → http://localhost:4200
```

Abre `http://localhost:4200`: sin sesión redirige a `/login`. Entra con el correo y la contraseña del admin de tu `.env` (`***`).

### 5. Estructura

```
frontend/src/app/
├── app.ts · app.config.ts · app.routes.ts     rutas con lazy loading y guards
├── core/
│   ├── auth/       auth.service (signals, sessionStorage, 1 h) · auth.interceptor · auth.guard
│   ├── http/       api.service (cliente tipado) · recurso.service (CRUD común) · mensaje-error (400…500 → español)
│   └── notificaciones/  notificacion.service (mensajes de éxito)
├── layout/shell/   barra lateral, cabecera con usuario y Cerrar sesión
├── shared/         modelos · validadores (cédula, correo, teléfono, texto, número) · utilidades · ui/dialogo-confirmacion
├── features/       auth/login · clientes (servicio, lista, formulario) · membresias (servicio, lista, formulario)
└── testing/        datos.ts y dom.ts (solo pruebas)
```

Decisiones:
- **Sesión**: el token va en `sessionStorage` (clave `gimnasio.sesion`) con su vencimiento (`expiresIn` del back, 1 h). Al vencer, `token()` cierra la sesión; el guard y el interceptor dejan de enviarlo.
- **Interceptor**: agrega `Authorization: Bearer` solo a URL que empiezan por `apiUrl`. Ante un 401 de la API (salvo el del propio login) cierra sesión y navega a `/login?motivo=sesion-expirada`.
- **Errores**: `ApiService` convierte todo error en `ErrorApi { estado, message }`. Para 400/404/409/422 muestra el mensaje del back; 401, 413, 429, 5xx y sin conexión tienen textos fijos (nunca se muestra el detalle de un 500). El login muestra siempre `Credenciales inválidas` ante un 401.
- **Validaciones**: copian las reglas y mensajes del back (`src/modules/cliente/cliente.validaciones.js`, `src/modules/membresia/membresia.validaciones.js`, `src/modules/auth/auth.validaciones.js`) con los mismos datos de prueba.
- **Eliminar**: diálogo propio (`role="alertdialog"`), no `window.confirm`, para que Playwright lo pueda usar.
- **`data-testid`** estables para la fase 5: `campo-<campo>`, `error-<campo>`, `boton-guardar`, `boton-cancelar`, `boton-ingresar`, `boton-nuevo-cliente`, `boton-nueva-membresia`, `boton-editar-<id>`, `boton-eliminar-<id>`, `boton-confirmar`, `fila-cliente-<id>`, `fila-membresia-<id>`, `tabla-clientes`, `tabla-membresias`, `campo-buscar`, `mensaje-error`, `mensaje-exito`, `estado-cargando`, `estado-vacio`, `boton-cerrar-sesion`, `usuario-actual`, `nav-<modulo>`.

### 6. Pruebas con Vitest

```powershell
cd frontend
npm test                             # ng test en modo watch (ciclo TDD)
npm run test:cov                     # ng test --coverage --watch=false
npx ng test --watch=false --include="src/app/features/clientes/**/*.spec.ts"   # solo un módulo
```

Umbral en `frontend/angular.json` (`test.options.coverageThresholds`): **90 %** en statements, branches, functions y lines; si alguna baja, el comando termina con error.

Archivos excluidos de la cobertura (`coverageExclude`), todos generados, de configuración o solo de pruebas:

| Archivo | Motivo |
|---|---|
| `src/main.ts` | arranque generado por Angular |
| `src/environments/**` | configuración por entorno |
| `src/app/app.config.ts` | proveedores (router, HttpClient, interceptor) |
| `src/app/app.routes.ts` | tabla de rutas (igual se prueba en `app.spec.ts` con `RouterTestingHarness`) |
| `src/app/testing/**` | datos y helpers de prueba |
| `src/**/*.spec.ts` | las propias pruebas |

### 7. Reporte HTML de cobertura

```powershell
cd frontend
npm run test:cov
start coverage\frontend\index.html
```

`coverage/frontend/lcov.info` queda listo para SonarQube (integración completa en la fase 7).

### 8. Compilar

```powershell
cd frontend
npx ng build                         # dist/frontend, sin errores ni avisos de presupuesto
```

### 9. Prueba real contra el back (`curl.exe` con el origen del front)

Con la API arriba, todas las peticiones llevan `-H "Origin: http://localhost:4200"` y la respuesta debe traer `Access-Control-Allow-Origin: http://localhost:4200`:

```powershell
$api = 'http://localhost:3000'; $o = 'Origin: http://localhost:4200'
curl.exe -i -X OPTIONS "$api/api/clientes" -H $o -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: authorization,content-type"
# 204, Access-Control-Allow-Origin: http://localhost:4200 y Allow-Headers con Authorization

$login = Join-Path $env:TEMP 'login-gimnasio.json'
@{ email = Read-Host 'Correo del admin'; password = Read-Host 'Contraseña del admin' } | ConvertTo-Json | Set-Content -Encoding utf8 $login
$token = (curl.exe -s -X POST "$api/api/auth/login" -H $o -H "Content-Type: application/json" --data "@$login" | ConvertFrom-Json).token
Remove-Item $login

curl.exe -i "$api/api/clientes" -H $o -H "Authorization: Bearer $token"      # 200
curl.exe -i "$api/api/membresias" -H $o -H "Authorization: Bearer $token"    # 200
```

Resultado de referencia (2026-12-12, API contra Docker): 16/16 pasos correctos: preflight 204, login 200 (`expiresIn: 3600`), clave mala 401, sin token 401, listar clientes 200, crear cliente 201 (correo en minúsculas), cédula repetida 409, cédula inválida 400, editar 200, eliminar 204, crear membresía 201 (`" Prueba F3 … "` → `"prueba f3 …"`), nombre repetido en mayúsculas 409, listar 200, editar 200, eliminar 204 y origen ajeno sin `Access-Control-Allow-Origin`. Los registros de prueba se borraron al final.

### 10. Resultados de referencia

| Verificación | Resultado |
|---|---|
| `npm run test:cov` (front) | 23 archivos, **249 pruebas**, 0 fallos |
| Cobertura del front | statements 100 % · branches 100 % · functions 100 % · lines 100 % |
| `npx ng build` | sin errores ni avisos |
| `npm run lint` (raíz) | 0 errores |
| `npm test` (back) | 54 suites, 451 pruebas, 0 fallos |

### 11. Qué mostrar en la exposición de la fase 3

1. **TDD**: un ciclo en vivo con `npm test` en watch: escribir una prueba de `cedula.validator.spec.ts` (Red), ver el fallo, implementar (Green). Señalar los comentarios `// Arrange`, `// Act`, `// Assert` y los IDs `CP-*`.
2. **Mismas reglas que el back, datos ficticios**: `testing/datos.ts` usa como clientes a los integrantes del equipo (Maycol Celi, Rubén Bustos, Andres Espinosa, Danny Tiupul) con datos de contacto **falsos**: cédulas inventadas (`0100000009`, `0200000008`, `3000000004`…), correos `@ejemplo.com` y teléfono `0990000001`. Cada cédula inválida falla por una sola regla (verificador, longitud, provincia 25/00, tercer dígito 6) y todas se comprobaron contra `validarCedula` del back, así que ambos lados aceptan y rechazan lo mismo.
3. **Seguridad en el front**: `auth.interceptor.spec.ts` (Bearer solo hacia la API, 401 → logout) y `auth.guard.spec.ts`; en el navegador, DevTools → *Application* → *Session Storage* con `gimnasio.sesion`, y entrar a `/clientes` sin sesión redirige a `/login`.
4. **Login**: botón deshabilitado con datos inválidos, mensajes bajo cada campo, `Credenciales inválidas` con clave mala (y, tras 10 fallos, el aviso de 429).
5. **Clientes**: crear con cédula inválida (error en el campo), crear válido (mensaje de éxito), repetir la cédula (409 sin perder lo escrito), buscar «RUBEN» y encontrar a «Rubén Bustos» (sin tildes ni mayúsculas), editar y eliminar con el diálogo.
6. **Membresías**: vista previa «Se guardará como …» en minúsculas, precio 0 rechazado, nombre repetido 409, eliminar.
7. **Cobertura**: `npm run test:cov` con las 4 métricas y el reporte `coverage\frontend\index.html`; explicar la tabla de exclusiones (sección 6).
8. **Conexión real**: la sección 9 con `curl.exe` mostrando `Access-Control-Allow-Origin: http://localhost:4200`.
9. **Trazabilidad**: casos CP-AUTH-11 a 16 y los UF de clientes y membresías marcados como *Existe* en la matriz.

### 12. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| El front dice «No se pudo conectar con el servidor» | La API no está en `apiUrl` (puerto 3000) o no arrancó: revisa la terminal 1 |
| Error de CORS en la consola del navegador | El front no está en `http://localhost:4200` o `CORS_ORIGIN` del `.env` es otro |
| `Port 4200 is already in use` | Cierra el otro `ng serve`; con otro puerto el back rechaza el origen |
| Vuelve a `/login` con «Tu sesión expiró» | Pasó 1 h o el token dejó de ser válido (por ejemplo, cambió `JWT_SECRET`) |
| `npm run test:cov` falla con «Coverage for … does not meet threshold» | Alguna métrica bajó de 90 %: abre el reporte HTML y agrega la prueba que falta |

---

## Fase 4: front-end, pagos, accesos y reportes

Completa el front con los tres módulos que faltaban, conectados a la API real y hechos con TDD (Vitest, patrón Arrange-Act-Assert). La barra lateral ya no muestra *Próximamente*: los cinco módulos tienen ruta protegida por el guard.

### 1. Qué se agregó

| Pantalla | Ruta | Endpoints | Qué hace |
|---|---|---|---|
| Lista de pagos | `/pagos` | E15, E18 | Cliente, membresía, fecha de pago, vencimiento, monto y estado (**Pagado**, **Pendiente**, **Anulado** o **Vencido**, este último si un pago pagado ya pasó su vencimiento). Búsqueda por cliente, membresía o estado. Acciones según las transiciones del back: *Marcar pagado* (PENDIENTE → PAGADO), *Anular* con confirmación (PENDIENTE/PAGADO → ANULADO) y *Renovar* |
| Registrar pago | `/pagos/nuevo` y `/pagos/nuevo?cliente=&membresia=` (Renovar) | E14, E16 | Combo de cliente (nombre · cédula) y de membresía (nombre · precio · días), fecha (hoy por defecto), estado Pagado/Pendiente y monto que **se autocompleta con el precio**. Resumen con monto, fecha y **vencimiento estimado**; si la membresía sigue vigente, avisa la **renovación anticipada** y encadena el vencimiento como el back. Al guardar, avisa «Pago registrado. Vence el dd/mm/aaaa» con la fecha que devolvió el back |
| Accesos | `/accesos` | E19 a E22 | Registrar entrada o salida de un cliente; **Dentro ahora** (con salida en un clic); **Historial** con estado Abierto/Cerrado, permanencia en minutos y filtro por cliente (`?id_cliente=` en el back). Los rechazos se muestran con título: **Acceso denegado** (422, con enlace a registrar el pago de ese cliente), **Movimiento rechazado** (409) y **Cliente no encontrado** (404) |
| Reporte de vencimientos | `/reportes/vencimientos` | E23, E24 | Filtros *días* (1 a 365, 7 por defecto) y *fecha* (hoy). Totales, tabla de **por vencer** (vence hoy / 1 día / n días) y de **morosos** con motivo (Membresía vencida / Pago pendiente) |
| Reporte de asistencia | `/reportes/asistencia` | E25 | Filtros *desde* y *hasta* (últimos 30 días por defecto). Valida en el front `desde ≤ hasta` y rango ≤ 366 días **sin llamar a la API**. Visitas, minutos totales y accesos abiertos por cliente |

Archivos nuevos (todos con su `.spec.ts` al lado):

```
frontend/src/app/
├── core/http/api.service.ts            + patch() y parámetros de consulta
├── shared/modelos/                     pago.ts · acceso.ts · reporte.ts
├── shared/utilidades/fechas.ts         hoy, esFechaValida, sumarDias, diasEntre (copia de src/shared/fechas.js)
├── shared/validadores/                 fecha.validator.ts (fechaValida, rangoFechas) · numero.validator.ts (+ maxDecimales)
├── shared/ui/dialogo-confirmacion/     + textoConfirmar / textoOcupado («Anular», «Anulando…»)
├── features/pagos/                     pago.service · estado-pago · pagos-lista · pago-form
├── features/accesos/                   acceso.service · control-acceso
└── features/reportes/                  reporte.service · reportes (pestañas) · reporte-vencimientos · reporte-asistencia
```

Otros cambios: rutas nuevas en `app.routes.ts`, barra lateral sin *Próximamente* (`layout/shell`), estilos de etiquetas de estado, `select`, resumen, filtros y pestañas en `styles.css`, y **`ng lint`** con angular-eslint (`frontend/eslint.config.js`, target `lint` en `angular.json`, script `npm run lint`). Dependencias nuevas, solo de desarrollo y solo en `frontend/package.json`: `angular-eslint` y las que instala su schematic (`eslint`, `typescript-eslint`, `@eslint/js`).

Decisiones:
- **Reglas copiadas del back**: fechas `YYYY-MM-DD` reales y suma de días (`src/shared/fechas.js`), monto > 0, < 1 000 000 y con 2 decimales como máximo (`pago.validaciones.js`), transiciones de estado (`TRANSICIONES`), días 1 a 365 y rango de asistencia ≤ 366 días con los mismos mensajes. Los datos de prueba son los de los tests del back.
- **El front no inventa reglas de negocio**: el monto se puede editar (para que el 422 «monto distinto del precio» se pueda mostrar y probar en E2E) y el vencimiento que se informa al guardar es el que devuelve el back.
- **Entrada y salida sin fecha**: el front envía solo `id_cliente`; la hora la pone el back, así la permanencia no depende del reloj del navegador.
- Las horas de los accesos llegan en UTC (`...Z`) y se muestran en hora local (`dd/MM/yyyy HH:mm`); las fechas de pagos y reportes son texto y se muestran como `dd/MM/yyyy`.
- **`data-testid` nuevos** para la fase 5 (Playwright): `nav-pagos`, `nav-accesos`, `nav-reportes`, `boton-nuevo-pago`, `tabla-pagos`, `fila-pago-<id>`, `estado-pago-<id>`, `boton-pagar-<id>`, `boton-anular-<id>`, `boton-renovar-<id>`, `formulario-pago`, `campo-id_cliente`, `campo-id_membresia`, `campo-fecha_pago`, `campo-estado`, `campo-monto`, `ayuda-monto`, `resumen-monto`, `resumen-fecha_pago`, `resumen-vencimiento`, `aviso-renovacion`, `aviso-pendiente`, `boton-entrada`, `boton-salida`, `boton-salida-<idCliente>`, `tabla-dentro`, `fila-dentro-<idCliente>`, `contador-dentro`, `estado-vacio-dentro`, `campo-filtro-cliente`, `tabla-accesos`, `fila-acceso-<id>`, `estado-acceso-<id>`, `titulo-rechazo`, `enlace-registrar-pago`, `pestana-vencimientos`, `pestana-asistencia`, `campo-dias`, `campo-fecha`, `campo-desde`, `campo-hasta`, `boton-consultar`, `error-rango`, `total-por-vencer`, `total-morosos`, `tabla-por-vencer`, `fila-por-vencer-<id>`, `restantes-<id>`, `tabla-morosos`, `fila-moroso-<id>`, `motivo-<id>`, `total-visitas`, `rango-reporte`, `tabla-asistencia`, `fila-asistencia-<id>`, `abiertos-<id>`, además de los comunes `mensaje-error`, `mensaje-exito`, `estado-cargando`, `estado-vacio`, `boton-guardar`, `boton-cancelar`, `boton-confirmar`.

### 2. Arrancar back y front

Igual que en la [fase 3, sección 4](#4-arrancar-back-y-front-para-verlo-en-el-navegador):

```powershell
# Terminal 1 (raíz)
docker compose up -d postgres        # o comprobar con: docker compose ps  → healthy
npm run seed:admin
npm run dev                          # API en http://localhost:3000

# Terminal 2
cd frontend
npm ci                               # la primera vez tras actualizar (angular-eslint es nuevo)
npm start                            # http://localhost:4200
```

### 3. Probar cada pantalla a mano

**Datos de ejemplo** (los mismos de las pruebas; nombres del equipo y datos de contacto inventados):

| Qué | Valores |
|---|---|
| Membresía | `mensual`, precio 30, 30 días |
| Clientes | Maycol Celi · `0100000009` · `maycol.celi@ejemplo.com` · `0990000001` |
| | Rubén Bustos · `0200000008` · `ruben.bustos@ejemplo.com` |
| | Andres Espinosa · `3000000004` · `andres.espinosa@ejemplo.com` |
| | Danny Tiupul · `0150000008` · `danny.tiupul@ejemplo.com` |

Crea primero la membresía y los cuatro clientes (Membresías y Clientes, fase 3). Después:

**Pagos** (`Pagos → + Registrar pago`):
1. **Pago válido (CP-PAG-01, 15)**: Maycol Celi + mensual. El monto se llena con 30 y el resumen muestra vencimiento = hoy + 30 días. Guardar → aviso verde «Pago registrado. Vence el …» y la fila con estado **Pagado**.
2. **Renovación (CP-PAG-03)**: en la fila de Maycol, *Renovar* → el formulario viene con Maycol y mensual elegidos y avisa «Renovación anticipada: la membresía sigue vigente hasta el …». Cambia la fecha a mañana (hoy daría 409 por duplicado): el vencimiento estimado se encadena (hoy + 60).
3. **Pago duplicado (CP-PAG-07)**: repite exactamente el pago del paso 1 → aviso rojo «Ya existe un pago de esa membresía para ese cliente en esa fecha» y el formulario conserva los datos.
4. **Monto distinto (CP-PAG-06)**: Rubén + mensual, cambia el monto a 25 → «El monto debe ser igual al precio de la membresía (30)» (422).
5. **Validaciones del front (CP-PAG-04)**: monto `0` o `10.123`, o fecha vacía → mensaje bajo el campo y *Guardar* deshabilitado.
6. **Pendiente (CP-PAG-02)**: Rubén + mensual + estado *Pendiente* → aviso «Un pago pendiente no da acceso…». En la lista aparece **Pendiente** con *Marcar pagado*.
7. **Vencido**: Andres + mensual con fecha de pago de hace 60 días → en la lista se ve **Vencido** (rojo).
8. **Anulado (CP-PAG-12)**: Danny + mensual hoy; en la lista, *Anular* → diálogo «Anular pago» → *Anular* → **Anulado** (tachado) y ya sin acciones.

**Accesos** (`Accesos`):
1. **Entrada válida (CP-ACC-01)**: elige Maycol → *Registrar entrada* → aviso «Entrada registrada: Maycol Celi»; aparece en **Dentro ahora** y en el historial como **Abierto** / «En curso».
2. **Doble entrada (CP-ACC-08)**: *Registrar entrada* otra vez → **Movimiento rechazado** · «El cliente ya tiene una entrada abierta» (409).
3. **Salida (CP-ACC-02)**: botón *Registrar salida* de su fila en «Dentro ahora» → «Salida registrada: Maycol Celi · N min»; en el historial pasa a **Cerrado** con la permanencia.
4. **Sin pago vigente (CP-ACC-07)**: elige Andres (vencido), Rubén (pendiente) o Danny (anulado) → *Registrar entrada* → **Acceso denegado** · «Membresía vencida o inexistente» (422) y el enlace «Registrar o renovar el pago de este cliente». Con Rubén: *Marcar pagado* en Pagos y vuelve a intentarlo → entra.
5. **Salida sin entrada (CP-ACC-09)**: elige un cliente que no está dentro → *Registrar salida* → **Movimiento rechazado** (409).
6. **Cliente inexistente (CP-ACC-06)**: el selector solo lista clientes existentes; para ver el 404, crea un cliente de prueba sin pagos, elígelo en Accesos, elimínalo desde Clientes en otra pestaña y pulsa *Registrar entrada* → **Cliente no encontrado** (404).
7. **Historial (CP-ACC-12)**: *Filtrar por cliente* → solo sus accesos (lo filtra el back).

**Reportes** (`Reportes`):
1. **Vencimientos (CP-REP-01, 03)**: con 7 días no aparece nadie (vencen en 30); con **30** días aparecen Maycol y Rubén. En **Morosos** aparece Andres con *Membresía vencida* (y quien tenga solo pagos pendientes, con *Pago pendiente*). Danny no aparece: un pago anulado no cuenta.
2. **Validación sin API (CP-REP-02, 08)**: días `0`, `366` o `1.5` → «Los días deben ser un número entero entre 1 y 365» y no se hace la consulta (pestaña *Network* de DevTools sin petición nueva).
3. **Asistencia (CP-REP-05)**: por defecto últimos 30 días: Maycol con sus visitas y minutos. *Desde* posterior a *Hasta*, o un rango de más de 366 días → mensaje bajo los filtros (CP-REP-06), sin consulta.

### 4. Pruebas con Vitest, cobertura, lint y build

```powershell
cd frontend
npm test                             # watch (ciclo TDD)
npm run test:cov                     # una corrida con cobertura (umbral 90 % en las 4 métricas)
npx ng test --watch=false --include="src/app/features/pagos/**/*.spec.ts"      # solo pagos
npx ng test --watch=false --include="src/app/features/accesos/**/*.spec.ts"    # solo accesos
npx ng test --watch=false --include="src/app/features/reportes/**/*.spec.ts"   # solo reportes
start coverage\frontend\index.html
npm run lint                         # ng lint (angular-eslint)
npx ng build                         # dist/frontend
```

Los archivos nuevos **no** se excluyen de la cobertura: `coverageExclude` sigue con la misma lista de la [fase 3](#6-pruebas-con-vitest). Las fechas de las pruebas se fijan con `vi.useFakeTimers({ toFake: ['Date'] })` y `vi.setSystemTime` (hoy = 2026-12-12), así los estados *Vencido* y los rangos por defecto no dependen del día en que se corran.

### 5. Prueba real contra el back (`curl.exe` con el origen del front)

Con la API arriba y el token obtenido como en la [fase 3, sección 9](#9-prueba-real-contra-el-back-curlexe-con-el-origen-del-front):

```powershell
$api = 'http://localhost:3000'; $o = 'Origin: http://localhost:4200'; $h = "Authorization: Bearer $token"
$cuerpo = Join-Path $env:TEMP 'cuerpo-gimnasio.json'
function Enviar($metodo, $ruta, $datos) {
  $datos | ConvertTo-Json -Compress | Set-Content -Encoding utf8NoBOM $cuerpo
  curl.exe -s -w "`n%{http_code}`n" -X $metodo "$api$ruta" -H $o -H $h -H "Content-Type: application/json" --data-binary "@$cuerpo"
}
$hoy = Get-Date -Format 'yyyy-MM-dd'
Enviar POST '/api/pagos' @{ id_cliente = 1; id_membresia = 1; fecha_pago = $hoy; monto = 30 }   # 201 con fecha_vencimiento
Enviar POST '/api/pagos' @{ id_cliente = 1; id_membresia = 1; fecha_pago = $hoy; monto = 30 }   # 409 duplicado
Enviar POST '/api/pagos' @{ id_cliente = 1; id_membresia = 1; fecha_pago = $hoy; monto = 25 }   # 422 (o 409 si la fecha ya tiene pago)
Enviar POST '/api/accesos/entrada' @{ id_cliente = 1 }                                          # 201
Enviar POST '/api/accesos/entrada' @{ id_cliente = 1 }                                          # 409 doble entrada
Enviar POST '/api/accesos/salida' @{ id_cliente = 1 }                                           # 200 con permanencia_minutos
Enviar POST '/api/accesos/entrada' @{ id_cliente = 999999 }                                     # 404
curl.exe -s "$api/api/reportes/vencimientos/por-vencer?dias=30" -H $o -H $h
curl.exe -s "$api/api/reportes/asistencia?desde=$hoy&hasta=$hoy" -H $o -H $h
Remove-Item $cuerpo
```

Resultado de referencia (2026-12-12, API contra Docker, back en el puerto 3000): **49/49 pasos correctos**: preflight 204 con `Access-Control-Allow-Origin: http://localhost:4200`; login 200; 3 clientes y 1 membresía creados; pago 201 con vencimiento hoy + 30 y `monto` numérico; vigencia 200; renovación con fecha de mañana 201 con vencimiento hoy + 60; duplicado 409; monto distinto 422; cliente y membresía inexistentes 404; fecha `2026-02-30` 400; entrada 201 (hora en UTC con `Z`); doble entrada 409; *dentro* con nombre y cédula; salida 200 con `permanencia_minutos`; segunda salida 409; historial con permanencia; entrada y salida de cliente inexistente 404; **pago vencido** → entrada 422; **pago pendiente** → entrada 422, PATCH a PAGADO 200 → entrada 201 → salida 200; **pago anulado** → entrada 422; ANULADO → PAGADO 422; PATCH de pago inexistente 404 y estado inválido 400; por vencer (60 días) con los dos clientes; `dias=0` 400; morosos 200 (el anulado no aparece); morosos con fecha inválida 400; asistencia del día con una visita por cliente; `desde > hasta` 400; sin token 401; origen ajeno sin `Access-Control-Allow-Origin`. Al final se borraron los accesos y pagos creados (`docker compose exec postgres psql … DELETE`, la API no los elimina) y los clientes y la membresía por la API (204), y se detuvo la API.

Las respuestas tienen exactamente los campos que usan los modelos del front (`shared/modelos/pago.ts`, `acceso.ts`, `reporte.ts`).

Observaciones del back (reportadas, **no** modificadas en esta fase; ver el plan, sección 8.1):
- La entrada calcula la vigencia con la fecha **UTC** del momento, mientras pagos y reportes usan la fecha **local**. En Ecuador, desde las 19:00, un cliente cuyo pago vence ese día recibiría 422. Propuesta: usar la misma fecha local en `acceso.servicio.js` y probarlo con un reloj fijo (F7).
- Un pago con fecha futura (por ejemplo, la renovación de mañana) no cuenta para *por vencer* ni para la vigencia hasta ese día. Es coherente con el back y el front lo refleja.

### 6. Resultados de referencia

| Verificación | Resultado |
|---|---|
| `npm run test:cov` (front) | 35 archivos, **444 pruebas**, 0 fallos (fase 3: 23 archivos, 249 pruebas) |
| Cobertura del front | statements 100 % · branches 100 % · functions 100 % · lines 100 % |
| `npm run lint` (front, `ng lint`) | All files pass linting (0 errores) |
| `npx ng build` | sin errores ni avisos |
| `npm run lint` (raíz) | 0 errores |
| `npm test` (back) | 54 suites, 451 pruebas, 0 fallos (sin cambios en el back) |
| Flujo real con `curl.exe` | 49/49 pasos |

### 7. Qué mostrar en la exposición de la fase 4

1. **Menú completo**: los cinco módulos sin *Próximamente*; entrar a `/pagos` sin sesión redirige a `/login` (`app.spec.ts`).
2. **TDD en vivo**: en `pago-form.spec.ts`, la prueba «debe autocompletar el monto con el precio cuando se elige la membresía» (CP-PAG-15): comentarla en el código para verla en rojo y volver a verde. Señalar `// Arrange`, `// Act`, `// Assert` y los IDs `CP-*`.
3. **Reglas copiadas del back con sus mismos datos**: `shared/utilidades/fechas.spec.ts` frente a `tests/shared/fechas.test.js`; `estado-pago.spec.ts` frente a `TRANSICIONES` de `pago.validaciones.js`.
4. **Pagos**: registro válido con el vencimiento estimado, renovación encadenada, 409 y 422 sin perder lo escrito, *Vencido*, *Marcar pagado* y *Anular* con diálogo.
5. **Accesos**: entrada, doble entrada (409), salida con minutos, cliente vencido/pendiente/anulado (422 con el enlace a registrar el pago) y el 404.
6. **Reportes**: por vencer con 7 y 30 días, morosos con motivo, asistencia y la validación de rango sin petición (DevTools → *Network*).
7. **Calidad**: `npm run test:cov` (444 pruebas, 100 %), `npm run lint` (0 errores) y `npx ng build` sin avisos.
8. **Conexión real**: la sección 5 con `curl.exe` y el resultado 49/49.
9. **Trazabilidad**: en la matriz, las filas Vitest de pagos, accesos y reportes en *Existe (F4)* y la hoja de ruta F0–F8 del plan.

### 8. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| «No hay clientes registrados» / «No hay membresías en el catálogo» en *Registrar pago* | Falta crear al menos un cliente y una membresía (los enlaces del aviso llevan a crearlos) |
| 409 al renovar | Mismo cliente, misma membresía y misma fecha que un pago no anulado: elige otra fecha |
| Entrada rechazada por la noche con un pago que vence hoy | Observación del back sobre UTC (sección 5) |
| `ng lint` no existe o falla al cargar la configuración | Falta `npm ci` en `frontend/` después de actualizar (angular-eslint es nuevo) |
| `npm run test:cov` falla por una prueba de fechas | No debería pasar: las pruebas fijan la fecha con `vi.setSystemTime`; revisa que no se haya quitado el `afterEach(() => vi.useRealTimers())` |

---

## Fase 5: pruebas E2E con Playwright (Chromium y Firefox)

Recorren el sistema de principio a fin desde el navegador (front real en `http://localhost:4200` contra la API real en `http://localhost:3000` y PostgreSQL de Docker), con casos correctos y erróneos, en **Chromium y Firefox**. Formato tomado del laboratorio 4: `playwright.config.ts` con dos proyectos, helper `login(page)`, pruebas positivas y negativas y pruebas de regresión.

### 1. Qué se agregó

```
e2e/
├── playwright.config.ts          proyectos chromium y firefox, webServer (Docker + semilla + API + front), reportes
├── playwright.demo.config.ts     FE-01 en Chromium visible y en cámara lenta (exposición)
├── helpers/
│   ├── entorno.ts                lee ADMIN_EMAIL, ADMIN_PASSWORD y DATABASE_URL del .env (nunca los imprime)
│   ├── sesion.ts                 login(page), enviarLogin, cerrarSesion, leerSesion
│   ├── datos.ts                  cédulas válidas únicas, nombres del equipo, correos @ejemplo.com, fechas
│   ├── api.ts                    cliente de la API autenticada (setup rápido)
│   ├── fixtures.ts               fixtures `api` y `escenario` (crea y BORRA los datos de cada prueba)
│   └── limpieza.ts               SQL para pagos y accesos (la API no los borra) y barrido final
├── scripts/limpiar-datos.ts      npm run e2e:limpiar (contar y borrar datos E2E a mano)
└── tests/
    ├── preparacion.setup.ts      verifica API, base y admin; barre restos de corridas interrumpidas
    ├── 01-login.spec.ts          sesión: login, logout, credenciales malas, guard, token manipulado, sesión vencida
    ├── 02-flujo-completo.spec.ts FE-01 camino feliz completo
    ├── 03-flujo-pagos.spec.ts    FE-02 pendiente, renovación, duplicado y anulación
    ├── 04-flujo-catalogo.spec.ts FE-03 CRUD de clientes y membresías, búsqueda, borrado con relaciones
    ├── 05-flujo-errores.spec.ts  FE-04 datos inválidos, duplicados, 409, 422, 404 y validaciones de reportes
    ├── 06-regresion.spec.ts      los 8 defectos corregidos en el parcial 1
    └── limpieza.teardown.ts      al final: cuenta los datos E2E que quedaron (deben ser 0) y los borra
```

Otros cambios: `@playwright/test` 1.66.0 como dependencia de desarrollo de la **raíz** (no hace falta otra: `dotenv` y `pg` ya estaban), scripts `e2e*` en `package.json`, carpetas generadas en `.gitignore` y en los `ignores` de `eslint.config.js`. Jest no las toma (`roots: tests, src`) y el back y el front no se modificaron.

Decisiones:
- **Setup por la API, prueba por la interfaz.** El cliente, la membresía o el pago previo que una prueba necesita se crean con la API autenticada (fixture `escenario`); lo que se está probando se hace con clics y teclado sobre los `data-testid` documentados en las fases 3 y 4, y se verifican en pantalla los **mensajes reales** del back y del front.
- **Datos propios y limpieza.** Cada prueba crea sus datos con los nombres del equipo (Maycol Celi, Rubén Bustos, Andres Espinosa, Danny Tiupul) y datos de contacto **inventados**: cédula válida generada al azar con el algoritmo del back, correo `e2e.<nombre>.<marca>@ejemplo.com`, teléfono `09900xxxxx` y membresía `e2e <tipo> <marca>`. Al terminar (pase o falle) se borran: pagos y accesos con SQL (la API no tiene DELETE para ellos) y clientes y membresías con la API. Por eso las pruebas corren en paralelo, en cualquier orden y se pueden repetir.
- **Base limpia comprobada.** El proyecto `limpieza` corre al final y falla si queda algún registro con esas marcas (cuenta = 0).
- **Rate limit desactivado** en la API que levanta Playwright (`RATE_LIMIT_ENABLED=false`): 100 logins en 2 minutos superarían el límite general. El 429 ya está cubierto por Jest (`tests/seguridad/rate-limit.test.js`) y Postman.
- **4 workers.** Con 6 (la mitad de los 12 núcleos), en una corrida Firefox se cerró solo a mitad de una prueba por falta de recursos (dos navegadores, `ng serve`, la API y Postgres a la vez). Con 4 es estable y además más rápido. Se cambia con `$env:E2E_WORKERS`.
- **Esperas por estado, nunca por tiempo.** Solo `expect(...)` con reintento automático (`toHaveText`, `toHaveURL`, `toHaveCount`…); no hay `waitForTimeout`.
- **Evidencia solo al fallar.** `trace: 'on-first-retry'` (un reintento configurado), `screenshot: 'only-on-failure'` y `video: 'retain-on-failure'`. La meta es 0 pruebas *flaky* en el reporte.

### 2. Requisitos

| Herramienta | Versión probada | Para qué |
|---|---|---|
| Node.js | 24.22.2 (`npm run e2e:limpiar` necesita ≥ 22.6, TypeScript nativo) | Playwright, API y front |
| `@playwright/test` | 1.66.0 | ejecutor E2E |
| Chromium / Firefox de Playwright | Chrome for Testing 160.0.8195.19 / Firefox 162.0 | navegadores |
| Docker Desktop | `docker compose` v2 (usa `--wait`) | PostgreSQL 16 de la fase 2 |
| `.env` en la raíz | con `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DATABASE_URL` y el resto de la fase 2 | credenciales del admin y limpieza |
| Front instalado | `frontend/node_modules` (fase 3) | `ng serve` |

### 3. Instalación (una vez por equipo)

```powershell
npm ci                                           # raíz: incluye @playwright/test
npx playwright install chromium firefox          # descarga los dos navegadores (~250 MB, en %LOCALAPPDATA%\ms-playwright)
cd frontend; npm ci; cd ..                        # si el front no estaba instalado
```

### 4. Levantar el entorno

**Automático (recomendado).** No hace falta abrir terminales: `npm run e2e` ejecuta los `webServer` de `e2e/playwright.config.ts`:

1. `docker compose up -d --wait postgres` (solo el servicio de este proyecto; si ya está *healthy* no lo toca),
2. `node scripts/seed-admin.js` (idempotente: `sin-cambios`),
3. `node src/server.js` con `RATE_LIMIT_ENABLED=false`, y espera `GET /health/db` = 200,
4. `npx ng serve --port 4200` en `frontend/` (con `PORT=4200`, porque el `.env` define `PORT=3000` para la API), y espera `http://localhost:4200`.

Al terminar, Playwright detiene la API y el front que levantó; Postgres queda corriendo. Si la API o el front **ya estaban arriba** en esos puertos, los reutiliza (`reuseExistingServer`) y no los detiene.

**Manual (para reutilizar los servidores entre corridas).** Si levantas tú la API, hazlo con el rate limit apagado o las corridas largas recibirán 429:

```powershell
# Terminal 1 (raíz)
docker compose up -d --wait postgres
npm run seed:admin
$env:RATE_LIMIT_ENABLED = 'false'; npm start      # API en http://localhost:3000

# Terminal 2
cd frontend; npm start                            # http://localhost:4200
```

### 5. Correr las pruebas

| Qué | Comando (raíz) |
|---|---|
| Todo, Chromium y Firefox | `npm run e2e` |
| Solo Chromium | `npm run e2e:chromium` |
| Solo Firefox | `npm run e2e:firefox` |
| Modo UI (elegir, ver y depurar cada paso) | `npm run e2e:ui` |
| Un flujo en vivo, visible y lento (exposición) | `npm run e2e:demo` (pausa de 700 ms; otra: `$env:E2E_SLOWMO = 1200; npm run e2e:demo`) |
| Un archivo | `npx playwright test -c e2e e2e/tests/03-flujo-pagos.spec.ts` |
| Por ID de caso | `npx playwright test -c e2e -g "CP-ACC-08"` |
| Con navegador visible | `npx playwright test -c e2e --project=firefox --headed e2e/tests/01-login.spec.ts` |
| Paso a paso con el inspector | `npx playwright test -c e2e --project=chromium --debug -g "FE-01"` |
| Contar / borrar datos E2E a mano | `npm run e2e:limpiar -- --contar` / `npm run e2e:limpiar` |

Los proyectos `preparacion` y `limpieza` corren solos antes y después (también con `--project=chromium`), por eso la salida dice **102** pruebas: 50 por navegador + 2.

### 6. Reporte HTML, trazas, capturas y videos

```powershell
npm run e2e:reporte                               # abre e2e/playwright-report en http://localhost:9323
```

- El reporte agrupa por archivo y por navegador; filtra con `chromium`, `firefox`, `flaky` o un ID (`CP-PAG-13`). Cada prueba muestra sus `test.step` (FE-01 tiene los 8 pasos del plan) y las anotaciones de los proyectos `preparacion` y `limpieza` (conteo E2E antes y después).
- **Trazas**: se generan en el primer reintento de una prueba que falló. Se abren desde el reporte (pestaña *Traces*) o con `npx playwright show-trace e2e\test-results\<carpeta-de-la-prueba>\trace.zip`. Para mostrar una traza aunque todo pase: `npx playwright test -c e2e --project=chromium --trace on -g "FE-01"` y luego `npm run e2e:reporte`.
- **Capturas y video** (`test-failed-1.png`, `video.webm`) quedan en `e2e\test-results\<carpeta>\` solo si la prueba falla. El modo demo graba siempre el video en `e2e\test-results-demo\` y su reporte va a `e2e\playwright-report-demo` (`npx playwright show-report e2e/playwright-report-demo`).
- Todas esas carpetas están en `.gitignore`. **No las publiques ni las subas**: una traza incluye el tráfico de red de la prueba (el token de la sesión y, en las de login, lo que se escribió en el formulario).

### 7. Cómo escribir una prueba nueva

```ts
/**
 * FE-0x: <flujo>. Casos: CP-XXX-nn. Requisito: RF-XXX-nn.
 */
import { test, expect, irA, mensajeError, mensajeExito } from '../helpers/fixtures';
import { login } from '../helpers/sesion';

test('CP-ACC-09 ERRÓNEO: salida sin entrada abierta (409)', async ({ page, escenario }) => {
  // Arrange: datos propios por la API (se borran solos al terminar)
  const cliente = await escenario.cliente('Rubén Bustos');
  await escenario.pago(cliente, await escenario.membresia());
  await login(page);
  await irA(page, 'accesos');

  // Act: lo que se prueba, por la interfaz
  await page.getByTestId('campo-id_cliente').selectOption(String(cliente.id_cliente));
  await page.getByTestId('boton-salida').click();

  // Assert: el mensaje real en pantalla
  await expect(page.getByTestId('titulo-rechazo')).toHaveText('Movimiento rechazado');
  await expect(mensajeError(page)).toContainText('El cliente no tiene una entrada abierta');
});
```

Reglas:
1. Importa `test` y `expect` de `helpers/fixtures` (no de `@playwright/test`) para tener `escenario` y la limpieza.
2. Crea los datos con `escenario.cliente()`, `escenario.membresia()` y `escenario.pago()`. Si el cliente o la membresía se crean desde la interfaz, pide antes los datos con `escenario.clienteParaPantalla()` o `escenario.membresiaParaPantalla()` (así se borran aunque la prueba falle) y luego obtén el id con `escenario.clienteCreado(cedula)` o `escenario.membresiaCreada(nombre)`.
3. Ubica los elementos por `data-testid` y las filas por id (`fila-cliente-<id>`): la base puede tener datos de otras pruebas en paralelo. En los `<select>` de Angular elige por texto con `elegirOpcion(select, texto)`.
4. Nada de `waitForTimeout`: espera estados con `expect`.
5. Pon el ID del caso y VÁLIDO/ERRÓNEO en el título y el flujo en el comentario de cabecera; agrega la prueba a la matriz.
6. Nunca escribas credenciales: `login(page)` las lee del `.env`.

### 8. Casos por archivo

| Archivo | Flujo | Pruebas por navegador | Casos |
|---|---|---|---|
| `01-login.spec.ts` | FE-01 (pasos 1 y 8) y FE-04 (sesión) | 12 | CP-AUTH-11, 15, 16 (5 rutas + válido), 17, 18 (clave mala y usuario inexistente) |
| `02-flujo-completo.spec.ts` | FE-01 | 1 (8 pasos) | CP-AUTH-17, CP-MEM-01, CP-CLI-01, 05, CP-PAG-01, 15, CP-ACC-01, 02, 11, 12, CP-REP-07, 08 |
| `03-flujo-pagos.spec.ts` | FE-02 | 5 | CP-PAG-02, 03, 07, 12, 13, CP-ACC-07 |
| `04-flujo-catalogo.spec.ts` | FE-03 | 6 | CP-MEM-01, 08, 11, 13, 14, CP-CLI-01, 05, 16, 19, 20 |
| `05-flujo-errores.spec.ts` | FE-04 | 18 | CP-CLI-04, 06, 07, 11, 12, 13, 14, 15, 23, CP-MEM-02, 05, 06, 07, 10, CP-PAG-04, 05, 06, CP-ACC-06, 07, 08, 09, CP-SYS-10, CP-REP-02, 06, 08 |
| `06-regresion.spec.ts` | Regresión del parcial 1 | 8 | D1 a D8 (CP-PAG-10, CP-ACC-07, CP-CLI-06, CP-CLI-15, CP-MEM-02, CP-MEM-01, CP-ACC-08, CP-ACC-02) |
| **Total** | | **50** (× 2 navegadores = 100, + preparación y limpieza = 102) | |

Pares VÁLIDO/ERRÓNEO destacados: login correcto / clave mala; ruta protegida con y sin sesión; cliente con errores que se corrige y se guarda; cédula repetida → cédula nueva; monto 25 (422) → 30; pago pendiente (422) → marcado pagado → entra; doble entrada; anular con *Cancelar* y con *Confirmar*; renovar mañana (encadena) / renovar hoy (409).

Regresión (8 defectos de `correccion-parcial-1.md`): D1 día del vencimiento vigente (aviso de renovación con vigencia hasta hoy y «Vence hoy» sin ser moroso), D2 PENDIENTE y ANULADO sin acceso y PAGADO con acceso, D3 cédula de 9 dígitos rechazada (y `maxlength` deja 10 al teclear 11), D4 correo de otro cliente en mayúsculas al editar (409), D5 precio 0, D6 nombre de membresía recortado y en minúsculas, D7 segunda entrada abierta (409, sigue habiendo 1 abierta), D8 permanencia de **90 min** con una entrada registrada hace 90 minutos (con el defecto saldría 1 o 1.5). D3 y D5 los frena primero el validador del front; la regla del back la cubre Jest.

Dos rechazos del back que la interfaz no deja provocar directamente se prueban con un cambio hecho «desde otra sesión» (la API) mientras la pantalla está abierta: ANULADO → PAGADO (CP-PAG-13, la lista todavía ofrecía *Marcar pagado*) y cliente eliminado antes de registrar la entrada o el pago (404, CP-ACC-06 y CP-PAG-05).

### 9. Resultados de referencia (2026-12-12, Windows 11, 12 núcleos)

| Verificación | Resultado |
|---|---|
| `npm run e2e`, corrida 1 | **102 passed**, 0 flaky, 0 reintentos · 1.6 min |
| `npm run e2e`, corrida 2 (seguida) | **102 passed**, 0 flaky, 0 reintentos · 1.6 min |
| `npm run e2e:chromium` | 52 passed · 29 s |
| `npm run e2e:firefox` | 52 passed · 1.3 min |
| `npm run e2e:demo` | 3 passed (FE-01 visible con video) |
| Base al terminar | `npm run e2e:limpiar -- --contar` → `{ clientes: 0, membresias: 0, pagos: 0, accesos: 0 }` |
| Procesos | API (3000) y front (4200) detenidos por Playwright; Postgres sigue *healthy* |
| `npm test` (back) | 54 suites, 451 pruebas, 0 fallos |
| `npm run lint` (back) | 0 errores |
| `npm run test:cov` (front) | 35 archivos, 444 pruebas; 100 % statements, branches, functions y lines |
| `npm run lint` (front, `ng lint`) | All files pass linting |

### 10. Qué mostrar en la exposición (en orden)

1. **Estructura**: `e2e/playwright.config.ts` (proyectos `chromium` y `firefox`, `webServer` que levanta Docker, semilla, API y front, `trace: on-first-retry`, reporte HTML) y la carpeta `helpers/` (comparar `login(page)` con el del laboratorio 4).
2. **Datos y limpieza**: `helpers/datos.ts` (cédula válida generada con el mismo algoritmo del back, nombres del equipo, contacto inventado) y `helpers/fixtures.ts` (crea por la API, borra al terminar).
3. **En vivo**: `npm run e2e:demo` → Chromium visible recorriendo FE-01: membresía, cliente, pago con monto automático y vencimiento, entrada, salida con minutos, reportes y cerrar sesión.
4. **Suite completa**: `npm run e2e` → 102 passed en Chromium y Firefox (o mostrar la salida guardada si no hay tiempo).
5. **Reporte**: `npm run e2e:reporte` → filtrar por `firefox`, abrir FE-01 con sus 8 pasos, un caso ERRÓNEO (por ejemplo CP-PAG-13) y la anotación de `limpieza` con el conteo 0.
6. **Traza**: `npx playwright test -c e2e --project=chromium --trace on -g "CP-ACC-08"`, abrirla desde el reporte y recorrer la línea de tiempo (DOM, red, consola).
7. **Casos erróneos**: `05-flujo-errores.spec.ts` (mensajes reales del back: 409, 422, 404, 400) y `01-login.spec.ts` (token manipulado → «Tu sesión expiró»).
8. **Regresión**: `06-regresion.spec.ts`, en especial D8 (90 min) y D1 (vence hoy).
9. **Base limpia**: `npm run e2e:limpiar -- --contar` → todo en 0.
10. **Trazabilidad**: matriz con las filas Playwright en *Existe (F5)* y el plan con los casos y la fila F5 de la hoja de ruta en *Hecha*.

### 11. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `Executable doesn't exist at ...ms-playwright...` | Faltan los navegadores: `npx playwright install chromium firefox` |
| `Timed out waiting 180000ms from config.webServer` en el front | `frontend/node_modules` sin instalar (`cd frontend; npm ci`) o el puerto 4200 ocupado por otro proceso que no responde |
| `Falta ADMIN_EMAIL en el .env` | Copia `.env.example` a `.env` y complétalo (fase 2) |
| Falla `preparacion` en el login | El admin no está sembrado o la base es otra: `npm run seed:admin` |
| Varias pruebas con «Demasiadas peticiones» | La API que reutilizó Playwright tiene el rate limit activo: deténla y deja que Playwright la levante, o arráncala con `$env:RATE_LIMIT_ENABLED = 'false'` |
| `Target page, context or browser has been closed` en Firefox | Falta de recursos: baja los workers (`$env:E2E_WORKERS = 2; npm run e2e`) |
| Falla `limpieza` con un conteo > 0 | Una prueba creó datos sin registrarlos en `escenario`; ya se barrieron, revisa la prueba nueva |
| `docker compose ... --wait` no existe | Docker Compose v1: actualiza Docker Desktop |

### 12. Hallazgos

Reportados, **no** corregidos (el back y el front no se tocaron en esta fase):

1. **Reporte de asistencia y hora UTC.** `reporte.asistencia.repositorio.js` filtra `fecha_hora_entrada >= desde AND < hasta + 1 día` comparando con la hora de entrada guardada en **UTC**, mientras «hoy» (por defecto en el front y en el back) es la fecha **local**. En Ecuador (UTC-5), una visita hecha después de las 19:00 no aparece en el reporte que termina hoy (por ejemplo, el de los últimos 30 días) y una visita de ayer después de las 19:00 se cuenta como de hoy. Es la misma causa que la observación de la entrada en la fase 4. FE-01 consulta la asistencia con «hasta = mañana» para no depender de la hora a la que se ejecute. Propuesta para la F7: convertir el rango local a UTC (o comparar en la zona del gimnasio) y probarlo con un reloj fijo.
2. **Por diseño, no defecto**: la lista de pagos oculta *Marcar pagado* en un pago ANULADO, así que el 422 de ANULADO → PAGADO solo aparece si otra sesión lo anuló mientras la lista estaba abierta (así se prueba CP-PAG-13).

---

## Fase 6: estrés con JMeter y seguridad con OWASP ZAP

Pruebas de rendimiento (carga, estrés y pico) con **Apache JMeter 5.6.3** y de seguridad (escaneo pasivo y activo autenticado, antes y después) con **OWASP ZAP 2.17.0**, siempre contra el back local (`http://localhost:3000`) sobre el PostgreSQL de Docker, **nunca** contra una base remota. Resultados completos: [`resultados-estres-jmeter.md`](resultados-estres-jmeter.md) y [`resultados-seguridad-zap.md`](resultados-seguridad-zap.md).

### 1. Qué se agregó

| Ruta | Contenido |
|---|---|
| `pruebas/jmeter/gimnasio.jmx` | Plan de JMeter: setUp (login y datos base), 7 grupos de hilos, tearDown, aserciones, timers y listeners |
| `pruebas/jmeter/perfiles/*.properties` | Perfiles `carga`, `estres` y `pico` (hilos, rampa, duración, pausas, título del reporte) |
| `pruebas/jmeter/datos/clientes.csv` | 40 000 clientes de prueba: nombre de un integrante del equipo y cédula válida y única |
| `pruebas/jmeter/scripts/` | `generar-datos.js` (CSV), `ejecutar-perfil.ps1` (CLI + reporte + resumen + limpieza), `resumir-resultados.js` (veredicto), `limpiar-datos.js` |
| `pruebas/jmeter/resumenes/` | Resumen en Markdown y JSON de cada corrida (versionado) |
| `pruebas/zap/openapi.json` | OpenAPI 3.0.3 con los 25 endpoints reales, esquemas, errores y `bearerAuth` |
| `pruebas/zap/gimnasio-zap.yaml` | Plan del Automation Framework: comprobación de que va autenticado, importación OpenAPI, spider, pasivo, **activo** y reportes HTML/JSON/MD |
| `pruebas/zap/gimnasio-zap-sin-token.yaml` | Cada operación sin token debe responder 401 (`/health*`, 200) |
| `pruebas/zap/scripts/` | `ejecutar-zap.ps1` (login real → ZAP por CLI con `-Xmx1g` → restaurar base → buscar secretos) y `restaurar-base.js` |
| `src/modules/acceso/acceso.servicio.js` + `tests/acceso/acceso.servicio.test.js` | Corrección de la carrera CP-ACC-13 (500 → 409), con TDD (hallazgo de JMeter) |
| `src/config/db.js` + `tests/config/db.pool.test.js` + `.env.example` | Tamaño del pool de PostgreSQL configurable con `DB_POOL_MAX` (1–100, por defecto 10), con TDD (hallazgo de JMeter) |
| `src/shared/manejadorErrores.js` + `tests/seguridad/limites.test.js` | Texto con el carácter NUL (PostgreSQL 22021) → 400 en vez de 500, con TDD (hallazgo de ZAP) |
| `docs/resultados-estres-jmeter.md`, `docs/resultados-seguridad-zap.md` | Resultados reales, análisis y antes/después |

No se versionan (`.gitignore`): `pruebas/jmeter/resultados/` (`.jtl` y logs), `pruebas/jmeter/reportes/` (HTML), `pruebas/zap/reportes/` y `pruebas/zap/sesion/`, ni ningún `*.session*`, `*.jtl`, `jmeter.log` o `zap.log`.

### 2. Requisitos

| Herramienta | Versión probada | Dónde estaba en el equipo de referencia |
|---|---|---|
| Java | 21.0.9 (JMeter y ZAP piden 17 o más) | `java -version` |
| Apache JMeter | 5.6.3 | carpeta `apache-jmeter-5.6.3` junto al repo (`P2\apache-jmeter-5.6.3`) |
| OWASP ZAP | 2.17.0 (instalador de Windows) | `C:\Program Files\ZAP\Zed Attack Proxy\` (`zap.bat` y `zap-2.17.0.jar`) |
| Memoria libre | ≥ 3 GB | JMeter usa `-Xmx1g` y ZAP `-Xmx1g`; **una herramienta a la vez** (nunca back + JMeter + ZAP de más) |
| Docker + `.env` | los de la fase 2 | Postgres `gimnasio_postgres` en el 5433 |

No hace falta instalar nada más. Define la ruta de JMeter una vez por terminal:

```powershell
$env:JMETER_HOME = 'C:\ruta\apache-jmeter-5.6.3'   # carpeta que contiene bin\jmeter.bat
& "$env:JMETER_HOME\bin\jmeter.bat" --version
```

### 3. Preparar el entorno (antes de JMeter o ZAP)

```powershell
# 1. Base de Docker (si no estaba arriba) y conteo inicial
docker compose up -d postgres
node pruebas\jmeter\scripts\limpiar-datos.js --contar
# → tablas: {"cliente":0,"membresia":1,"pago":0,"acceso":0,"usuario":1}  (lo que tengas: anótalo)

# 2. Back en modo producción y SIN rate limit (terminal 1; solo para estas pruebas)
$env:RATE_LIMIT_ENABLED = 'false'; $env:NODE_ENV = 'production'; npm start
#    Para estrés y pico, con el pool de PostgreSQL más grande (por defecto 10):
$env:DB_POOL_MAX = '30'; $env:RATE_LIMIT_ENABLED = 'false'; $env:NODE_ENV = 'production'; npm start

# 3. Comprobar que apunta a Docker (terminal 2)
curl.exe -s http://localhost:3000/health/db      # {"estado":"ok","baseDeDatos":"conectada"}
```

Con el rate limit activo (300 peticiones/min por IP), JMeter y ZAP solo verían 429. El límite se prueba aparte (CP-AUTH-09 en Jest y en la fase 2 con `curl.exe`).

### 4. JMeter en la interfaz gráfica

**Abrir el plan.** Las credenciales del admin **no** están en el `.jmx`: el login las lee con `System.getenv`. Defínelas en la misma terminal antes de abrir JMeter (no las escribas en ningún archivo):

```powershell
$env:ADMIN_EMAIL = '***'; $env:ADMIN_PASSWORD = '***'      # los de tu .env
& "$env:JMETER_HOME\bin\jmeter.bat" -t pruebas\jmeter\gimnasio.jmx -q pruebas\jmeter\perfiles\carga.properties
```

`-q` carga un perfil; sin él se usan los valores por defecto (pocos hilos, 60 s), útiles para probar en la GUI.

**Qué contiene cada elemento** (árbol de la izquierda):

| Elemento | Para qué sirve |
|---|---|
| *Test Plan* → Variables | `host`, `puerto`, `timeoutMs`, `umbralMs` (2000), `pausaMs`/`pausaRangoMs`; todas leen una propiedad con `${__P(nombre,defecto)}`, así se cambian con `-J` sin editar el plan |
| *HTTP Request Defaults* (Config Element) | Protocolo, host, puerto, UTF-8, HttpClient4, timeouts: las peticiones solo indican método y ruta |
| *HTTP Header Manager* (raíz) | `Content-Type` y `Accept: application/json` |
| *Duration Assertion* (raíz) | Toda respuesta de más de `umbralMs` cuenta como fallida (umbral del punto de quiebre) |
| `00 setUp` | 1 hilo, 1 vez: login (**JSON Extractor** `token = $.token`, se publica como propiedad), membresía base `jm base …`, cliente fijo con su pago. Si falla, detiene la prueba |
| `01 Recepción` | Escenario principal: **CSV Data Set** (nombre, cédula) → crear cliente → consultar → pagar → vigencia → entrada → pagos del cliente → salida. *Header Manager* con `Authorization: Bearer ${token}` y *Uniform Random Timer* |
| `02 Consultas` | Lecturas: listados de clientes, membresías, pagos y accesos, quién está dentro, 3 reportes, `/health` y `/health/db` |
| `03 Administración` | Crear membresía (`jm …`) y consultarla por id |
| `04 Login` | Solo login en bucle: mide el costo de bcrypt aparte |
| `05 Casos erróneos` | 401 sin token, 401 token inválido, 400 cédula inválida, 409 cédula duplicada, 409 doble entrada, 400 id fuera de rango, 404 ruta inexistente. Cada aserción marca *Ignore Status* y exige el código exacto |
| `06 Carrera CP-ACC-13` | `hilosCarrera` entradas del mismo cliente soltadas a la vez por un *Synchronizing Timer*: una 201 y el resto 409 |
| `07 Pico` | Solo en el perfil de pico: 280 hilos que llegan juntos (300 con la base), inician sesión y repiten alta, pago, entrada y salida |
| `99 tearDown` | Verifica que el cliente de la carrera tenga como máximo una entrada abierta (*JSR223 Assertion*) y que `/health/db` responda |
| Aserciones de cada petición | *Response Assertion* de código (201/200/4xx) y de contenido, y *JSON Assertion* (`$.id_cliente`, `$.token`…) |
| *Summary Report*, *Aggregate Report*, *Response Time Graph* | Listeners para ver la corrida en la GUI |
| *View Results Tree* | **Desactivado**: guarda cada petición en memoria y sesga la medición. Actívalo solo para depurar con 1 o 2 hilos |

**Cambiar hilos y rampa.** Cada grupo usa `${__P(hilosFlujo,10)}`, `${__P(rampup,10)}`, `${__P(duracion,60)}`. Dos formas:
1. Sin editar el plan: abrir con otras propiedades, por ejemplo `-JhilosFlujo=5 -JhilosLecturas=2 -Jduracion=60 -Jrampup=10`, o con `-q` de un perfil.
2. Editando: en el grupo, reemplaza el campo *Number of Threads* por un número (no guardes el cambio si el plan es el del repositorio).

**Correr y leer.** Botón verde *Start* (Ctrl+R); *Clear All* (Ctrl+E) limpia los listeners. En *Summary Report* mira por petición: *# Samples*, *Average*, *Min/Max*, *Std. Dev.*, *Error %* y *Throughput*. En *Aggregate Report*: *Median*, *90 % Line*, *95 % Line*, *99 % Line* (percentiles). *Response Time Graph* dibuja el tiempo de cada petición a lo largo de la prueba. Al terminar, limpia los datos: `node pruebas\jmeter\scripts\limpiar-datos.js`.

### 5. JMeter por línea de comandos (tres perfiles)

| Perfil | Hilos | Rampa | Duración | Pausa | Objetivo y criterio (plan 5.5) |
|---|---|---|---|---|---|
| **carga** | 50 de negocio (35 recepción, 12 consultas, 3 catálogo) + 5 login + 1 errores + 20 carrera | 30 s | 5 min | 250–750 ms | Uso normal: error 0 %, p95 < 500 ms lecturas, < 800 ms escrituras, < 1000 ms login, ≥ 50 req/s |
| **estres** | escalones 100 → 200 → 300 (70/25/5 %), sin pausa; el de 400 se intentó y el equipo se quedó sin memoria (no hace falta: el quiebre está en 200) | 30 s | 2 min por escalón | 0 | Punto de quiebre: primer escalón con error > 5 % o p95 > 2 s; sin 500 |
| **pico** | 20 base → +280 en 5 s (a los 60 s, máximo 300) → 20 | 5 s | 4 min (60 base, 60 pico, 120 recuperación) | 250–750 ms | Error ≤ 5 % en el pico; p95 de recuperación ≤ p95 de carga + 20 % |

Con el back del paso 3 arriba:

```powershell
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil carga
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil estres -Escalones 100,200,300
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil pico
node pruebas\jmeter\scripts\resumir-resultados.js --consolidar-estres
```

El script carga `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env` solo en su proceso (no las imprime ni las pasa con `-J`, porque JMeter escribe las propiedades `-J` en su log), comprueba `/health/db`, usa `HEAP=-Xms512m -Xmx1g` (suficiente para 300 hilos) y ejecuta exactamente:

```powershell
jmeter.bat -n -t pruebas\jmeter\gimnasio.jmx -q pruebas\jmeter\perfiles\carga.properties `
  -l pruebas\jmeter\resultados\carga.jtl -j pruebas\jmeter\resultados\carga.log `
  -e -o pruebas\jmeter\reportes\carga
# estrés: además -JhilosFlujo=70 -JhilosLecturas=25 -JhilosCatalogo=5 (100 hilos), etc.
```

Luego genera `pruebas/jmeter/resumenes/<perfil>.md` con el veredicto y borra los datos que creó (cuenta antes y después). `-n` es sin GUI, `-t` el plan, `-l` el archivo de resultados, `-e -o` el reporte HTML (la carpeta debe no existir: el script la borra). Para regenerar un reporte desde un `.jtl`: `jmeter.bat -g pruebas\jmeter\resultados\carga.jtl -o pruebas\jmeter\reportes\carga-regenerado`.

**Abrir e interpretar el reporte HTML** (`start pruebas\jmeter\reportes\carga\index.html`):
- *Dashboard*: **APDEX** (1 = todos satisfechos; umbrales 500 ms satisfecho y 1500 ms tolerable), gráfico de torta *Requests Summary* (OK vs KO) y la tabla **Statistics** por petición (muestras, KO, % error, media, mín., máx., mediana, p90, p95, p99, transacciones/s, KB/s). *Errors* y *Top 5 Errors by sampler* dicen qué falló y con qué código.
- *Charts → Over Time*: *Response Times Over Time* (¿suben con el tiempo o con los hilos?), *Active Threads Over Time* (rampa y escalones), *Transactions Per Second* (meseta = saturación).
- *Charts → Throughput* y *Response Times*: *Response Time Percentiles* y *Response Time vs Threads* (cómo crece el tiempo con la concurrencia).
- Regla de lectura: si el throughput deja de crecer mientras los hilos aumentan y el tiempo de respuesta sube, el sistema está **saturado**; el primer escalón con error > 5 % o p95 > 2 s es el **punto de quiebre**.

### 6. ZAP en la interfaz gráfica

1. **Abrir ZAP** (menú Inicio → ZAP 2.17.0) → *No, I do not want to persist this session*.
2. **Puerto del proxy** fuera de 3000, 4200 y 8080: *Tools → Options → Network → Local Servers/Proxies* → puerto `8090`.
3. **Token** (no lo guardes en ningún archivo):
   ```powershell
   curl.exe -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{\"email\":\"***\",\"password\":\"***\"}'
   ```
   Copia el valor de `token`.
4. **Cabecera Authorization**: *Tools → Options → Replacer → Add…*: Description `Authorization Bearer`, Match Type *Request Header (will add if not present)*, Match String `Authorization`, Replacement String `Bearer <token>`, *Enable* marcado → Save.
5. **Importar la API**: *Import → Import an OpenAPI Definition from the Local File System* → `pruebas\zap\openapi.json`, *Target URL* `http://localhost:3000` → Import. En *Sites* aparecen las 18 rutas y en *History* una petición por operación (deben ser 200/201/4xx, no 401).
6. **Contexto**: en *Sites*, clic derecho en `http://localhost:3000` → *Include in Context → New Context* → nombre `Gimnasio` (queda `http://localhost:3000.*`).
7. **Escaneo activo**: clic derecho en el contexto o en el sitio → *Attack → Active Scan…* → *Context* `Gimnasio`, *Policy* `Default Policy` → *Start Scan*. La pestaña *Active Scan* muestra el avance por regla.
8. **Alertas**: pestaña *Alerts*, agrupadas por riesgo (High, Medium, Low, Informational). Cada alerta muestra URL, método, parámetro, ataque, **evidencia**, CWE/WASC, descripción y solución; *Request/Response* muestra la petición exacta.
9. **Reporte**: *Report → Generate Report…* → plantilla *Traditional HTML Report* → guárdalo en `pruebas\zap\reportes\` (fuera de git).
10. **Al cerrar**: borra la regla del Replacer (si no, queda guardada en `C:\Users\<usuario>\ZAP\config.xml` con el token) y no guardes la sesión dentro del repo; si la guardas, que sea en `pruebas\zap\sesion\`.

### 7. ZAP por línea de comandos (Automation Framework)

```powershell
.\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase antes      # y después de corregir: -Fase despues
```

Qué hace, en orden: comprueba `/health/db`; guarda una **foto** de `membresia`, `cliente`, `pago` y `acceso`; hace un **login real** y deja el JWT solo en las variables de entorno nativas de ZAP del proceso (`ZAP_AUTH_HEADER=Authorization`, `ZAP_AUTH_HEADER_SITE=localhost`, `ZAP_AUTH_HEADER_VALUE=Bearer ***`), con las que ZAP agrega la cabecera a cada petición; ejecuta (lo mismo que hace `zap.bat`, pero con la memoria limitada)

```powershell
cd "C:\Program Files\ZAP\Zed Attack Proxy"
java -Xmx1g -jar zap-2.17.0.jar -cmd -silent -host 127.0.0.1 -port 8090 -dir <home temporal> -autorun <repo>\pruebas\zap\gimnasio-zap.yaml
```

(comprobar autenticación → openapi → spider → pasivo → **activo** → reportes) y luego, ya sin las variables del token, `gimnasio-zap-sin-token.yaml` (cada operación sin token: 401); busca el token y la contraseña en los reportes y en el home temporal; borra el home temporal y **restaura** la base desde la foto.

> ZAP 2.17 **no** expande `${VARIABLE}` dentro de reglas del Replacer ni de cabeceras del *requestor*: envía el texto literal y todo responde 401. Por eso el token entra por `ZAP_AUTH_HEADER_VALUE` y el plan empieza exigiendo `200` en `GET /api/clientes` (si no, termina con aviso). `ZAP_AUTH_HEADER_SITE` compara solo el nombre de host: debe ser `localhost`, no `localhost:3000`. `-cmd` es sin GUI, `-autorun` ejecuta el plan y sale, `-silent` evita las llamadas de ZAP a internet.

Reportes: `pruebas\zap\reportes\zap-<fase>.html`, `.json`, `.md` y `zap-sin-token-<fase>.md`. Código de salida de ZAP: 0 sin problemas, 1 errores del plan, 2 avisos (en el plan sin token, un aviso = una ruta que no respondió 401).

### 8. Limpieza y verificación

```powershell
node pruebas\jmeter\scripts\limpiar-datos.js --contar     # mismos números que en el paso 3
node pruebas\zap\scripts\restaurar-base.js --contar
Select-String -Path pruebas\zap\reportes\*, pruebas\jmeter\resumenes\* -Pattern 'eyJhbGci' -List   # sin resultados: no hay JWT
```

Detén el back (Ctrl+C en la terminal 1). Postgres queda como estaba (`docker compose ps`: *healthy*).

### 9. Resultados obtenidos (2026-12-12)

Detalle y análisis en [`resultados-estres-jmeter.md`](resultados-estres-jmeter.md) y [`resultados-seguridad-zap.md`](resultados-seguridad-zap.md).

| Prueba | Resultado | Veredicto |
|---|---|---|
| Carga (56 hilos + carrera de 20, 5 min) | 26 048 muestras, 85,07 req/s, p95 311 ms, 0 % de error, 0 × 5xx | **Aprobado** (antes de corregir CP-ACC-13: 3 × 500, no aprobado) |
| Estrés 100 / 200 / 300 hilos (pool 30) | 144 / 205 / 233 req/s; p95 1 613 / 2 245 / 2 447 ms; error 0,25 / 9,34 / 26,06 %; 0 × 5xx | Punto de quiebre en **200 hilos** (con pool 10: 1,86 / 12,78 / 28,41 %) |
| Pico 20 → 300 → 20 | 91,87 % de error durante la ráfaga (280 logins simultáneos saturan el hilo de Node con bcrypt); recuperación inmediata (p95 8 ms); 0 × 5xx | **No aprobado**: riesgo documentado |
| ZAP autenticado (antes → después) | Alertas: 1 alta de confianza baja (Path Traversal, falso positivo), 1 baja (Timestamp, falso positivo), 2 informativas; 1 × 500 por carácter NUL en el log del back → 0 | Sin alertas reales altas o medias; 500 corregido |
| ZAP sin token | 23 operaciones → 401, `/health*` → 200, en las dos fases | Cumple |

### 10. Qué mostrar en la exposición (en orden)

1. **El plan en la GUI** (5 min): abrir `gimnasio.jmx` con `-q perfiles\carga.properties`; recorrer el árbol: variables con `__P`, *HTTP Request Defaults*, setUp con el login y el **JSON Extractor** `$.token`, *Header Manager* `Bearer ${token}`, **CSV Data Set** (abrir `clientes.csv`: nombres del equipo y cédulas válidas), aserciones de código y contenido, *Duration Assertion*, timers, grupo de errores y la carrera con el *Synchronizing Timer*. Comparar con el plan de clase (410 hilos, solo login y crear reserva, sin aserciones ni CSV).
2. **Corrida corta en vivo**: `-JhilosFlujo=5 -Jduracion=30`, *Start*, y leer *Summary Report* y *Aggregate Report*: «*Average* es la media; el **p95** dice que el 95 % de las peticiones tardó menos que eso, es lo que siente casi todo usuario; *Throughput* son peticiones por segundo que el sistema completa; *Error %* incluye aserciones fallidas, no solo HTTP 5xx».
3. **Reporte HTML de carga**: APDEX, tabla Statistics (veredicto: aprobado) y *Response Times Over Time*.
4. **Estrés**: la tabla de escalones de `resultados-estres-jmeter.md` y *Transactions Per Second* de un escalón alto: el throughput se aplana mientras los tiempos suben → saturación; explicar el punto de quiebre (200 hilos) y el cuello de botella: primero la espera por una conexión del pool (`/health` ~40 ms vs `/health/db` ~460 ms), después el único hilo de Node (bcrypt + listados sin paginación). Mostrar la tabla pool 10 vs pool 30.
5. **Pico**: *Active Threads Over Time* (la ráfaga) junto a *Response Times Over Time* (sube durante el pico y baja en la recuperación) y la tabla de tramos.
6. **Defecto encontrado por JMeter**: la carrera CP-ACC-13 daba 3 × 500; mostrar la prueba Jest nueva (roja antes, verde después), el cambio de 10 líneas en `acceso.servicio.js` y la corrida de carga después (0 × 500, 1 × 201 + 19 × 409). Igual con `DB_POOL_MAX` (estrés 100: error 1,86 % → 0,25 %).
7. **ZAP en la GUI**: importar `openapi.json`, la regla del Replacer, lanzar el activo unos segundos y abrir una alerta (URL, evidencia, CWE, solución).
8. **ZAP por CLI**: mostrar `gimnasio-zap.yaml` (jobs en orden, sin secretos: el token entra por `ZAP_AUTH_HEADER_VALUE`), contar la lección del primer escaneo sin autenticar y abrir `zap-antes.html` vs `zap-despues.html`. Mostrar el 500 por el carácter NUL (log del back) y la prueba Jest que lo cubre.
9. **Tabla antes/después** de `resultados-seguridad-zap.md`: cada alerta con su severidad, si es real o falso positivo y por qué; relación con los hallazgos de P2 (CSP, CORS, 500, `X-Powered-By`, `nosniff`) corregidos en la fase 2.
10. **Higiene**: `.gitignore` (sin `.jtl`, sesiones ni reportes crudos), la búsqueda de `eyJhbGci` sin resultados, la base con el mismo conteo que al inicio.

Cómo explicar cada alerta de ZAP: **riesgo** (impacto × probabilidad, High/Medium/Low/Informational), **confianza** (qué tan seguro está ZAP), **CWE** (tipo de debilidad), **evidencia** (lo que ZAP vio en la respuesta) y **por qué aplica o no** a una API que solo devuelve JSON con JWT en cabecera (sin cookies ni HTML).

### 11. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| El setUp falla en el login (400) y la prueba se detiene | Faltan `ADMIN_EMAIL`/`ADMIN_PASSWORD` en el entorno de JMeter: defínelas en la terminal antes de abrir `jmeter.bat` (el script lo hace solo) |
| Todas las peticiones dan 429 | El back corre con el rate limit activo: reinícialo con `$env:RATE_LIMIT_ENABLED='false'` |
| `Cannot write to ... reportes\carga` / `-o folder is not empty` | La carpeta del reporte debe no existir: bórrala (el script lo hace) |
| `CSV ... clientes.csv not found` | Abre JMeter con la ruta del `.jmx` del repo: el CSV se resuelve relativo al plan (`datos/clientes.csv`) |
| Muchos 409 en `CP-CLI-05` | Quedaron clientes de una corrida anterior con las mismas cédulas: `node pruebas\jmeter\scripts\limpiar-datos.js` |
| `java.lang.OutOfMemoryError` en JMeter | Sube el heap si hay memoria: `$env:HEAP='-Xms1g -Xmx2g'`; nunca dejes *View Results Tree* activo en CLI |
| El sistema operativo (o Claude Code) detiene procesos por falta de memoria | Corre **una cosa a la vez**: detén el back y JMeter antes de ZAP, cierra programas pesados y limita el estrés a 300 hilos |
| ZAP: `Address already in use` | Otro ZAP abierto en el 8090: ciérralo o usa `-Puerto 8091` |
| ZAP: las peticiones importadas dan 401 | GUI: el token venció (1 h) o la regla del Replacer está desactivada. CLI: falta `ZAP_AUTH_HEADER_VALUE` o `ZAP_AUTH_HEADER_SITE` tiene puerto (usa `localhost`); el job *Comprobar autenticación* lo avisa |
| ZAP: el plan sin token termina con código 2 | Alguna ruta respondió algo distinto de 401 sin token: revisa `zap-sin-token-<fase>.md` y la salida del *requestor* |

### 12. Hallazgos y cambios en el back de esta fase

| Origen | Hallazgo | Cambio (TDD: prueba primero en rojo) | Antes → después |
|---|---|---|---|
| JMeter, carga (CP-ACC-13) | 20 entradas simultáneas del mismo cliente: el índice único frenaba la segunda, pero la API respondía 500 | `acceso.servicio.js`: `23505` → 409; 2 pruebas en `acceso.servicio.test.js` | 3 × 500 → 0 (1 × 201 + 19 × 409) |
| JMeter, estrés | Espera por conexión del pool de `pg` (fijo en 10) | `db.js`: `DB_POOL_MAX` (1–100, por defecto 10); 10 pruebas en `db.pool.test.js` | Estrés 100: error 1,86 % → 0,25 %, p95 1 888 → 1 613 ms |
| ZAP, activo | Texto con `\u0000` → PostgreSQL 22021 → 500 | `manejadorErrores.js`: 22021 → 400; 2 pruebas en `limites.test.js` | 1 × 500 → 0 |
| JMeter, pico | 280 logins a la vez bloquean el hilo de Node (bcrypt en JavaScript) | **No se cambió** (cambio grande o de diseño): en producción el rate limit de login responde 429; opciones: `bcrypt` nativo o *worker*, varias instancias | Riesgo documentado |

Verificación final: Jest 465/465 (cobertura 97,53 / 95,95 / 96,8 / 97,47 %), lint del back con 0 problemas, Vitest 444/444 (100 %), `ng lint` sin problemas, Playwright 102/102 en Chromium y Firefox, base con el conteo inicial y sin secretos en los archivos nuevos.

---

## Fase 7: bug de hora, cobertura 90/90, SonarQube y CI

### 1. Qué se agregó

| Tema | Archivos |
|---|---|
| **Fecha de negocio** (una sola regla, zona `APP_TZ`, por defecto `America/Guayaquil`) | `src/shared/fechas.js` (`fechaNegocio`, `zonaNegocio`, `hoy`), usada por `acceso.validaciones.js`, `pago.vigencia.js`, `reporte.asistencia.servicio.js` y `reporte.asistencia.repositorio.js`; `src/app.js` no arranca con una `APP_TZ` inválida; `.env.example` |
| Pruebas del bug de hora (relojes simulados 18:59, 19:00 y 23:59) | `tests/shared/fechaNegocio.test.js`, `tests/acceso/acceso.zonaHoraria.test.js`, `tests/reporte-asistencia/reporte.asistencia.zonaHoraria.test.js`, `tests/integracion/zonaHoraria.integracion.test.js`, `tests/config/zonaNegocio.arranque.test.js`, `tests/helpers/reloj.js` |
| Casos pendientes del back | `tests/cliente/cliente.validaciones.limites.test.js` (CP-CLI-08 a 10, 12), `tests/membresia/membresia.validaciones.limites.test.js` (CP-MEM-03 a 06), `tests/integracion/integridad.integracion.test.js` (CP-CLI-19 y 20, CP-MEM-07 y 14 con pg-mem, OWASP API3) y `tests/integracion/baseEnMemoriaConCodigos.js` |
| Accesibilidad (hallazgo de SonarQube) | Estados de carga, aviso de sesión y mensaje de éxito con `<output>` en 11 plantillas; prueba `frontend/src/app/accesibilidad-estado.spec.ts` |
| SonarQube con back **y** front | `sonar-project.properties`; `frontend/angular.json` (lcov con `projectRoot: ".."`) |
| CI | `.github/workflows/ci.yml` (jobs `back`, `front` y `e2e`); `e2e/playwright.config.ts` acepta `E2E_REUSAR_SERVIDORES=true` |

### 2. El bug de hora: causa, regla y antes/después

**Causa exacta** (no había `CURRENT_DATE`, `NOW()` ni `AT TIME ZONE` en el SQL; el problema estaba en JavaScript y en una comparación SQL contra UTC):

1. `acceso.validaciones.js` → `extraerFechaYMD` hacía `toISOString().slice(0, 10)`: el **día UTC** del instante de entrada.
2. `pago.vigencia.js` y `shared/fechas.js` tenían **dos copias** de `hoy()` con la hora **local del proceso** (`getDate()`): el resultado cambiaba con la `TZ` del servidor (en un contenedor o en el CI suele ser UTC).
3. `reporte.asistencia.repositorio.js` filtraba `fecha_hora_entrada >= 'desde' AND < 'hasta + 1'`, pero `fecha_hora_entrada` se guarda en **UTC** (`src/config/db.js`), así que el día de corte era el día UTC.

**Regla única**: la *fecha de negocio* de un instante es el día calendario que marca el reloj del gimnasio en la zona `APP_TZ` (IANA; vacía = `America/Guayaquil`). Se calcula con `Intl.DateTimeFormat` y una zona explícita, así que no depende de la `TZ` del proceso ni de la de PostgreSQL. `hoy()` es la fecha de negocio de este instante. La consulta de asistencia trae un día extra a cada lado (cubre de UTC-12 a UTC+14) y el servicio se queda con las visitas cuya fecha de negocio cae en `[desde, hasta]`.

| Escenario (Ecuador, UTC-5) | Antes | Después |
|---|---|---|
| Pago vence el 11 dic; entrada el 11 dic a las **18:59** | 201 | 201 |
| Ídem a las **19:00** (en UTC ya es 12 dic) | **422** `Membresía vencida o inexistente` | 201 |
| Ídem a las **23:59** | **422** | 201 |
| Ídem el 12 dic a las 00:00 | 422 | 422 (correcto) |
| Asistencia del 11 dic con visitas a las 18:59, 19:00 y 23:59 del 11 y a las 21:00 del 10 | 2 visitas (perdía las de 19:00 y 23:59 y contaba la del 10) | **3** visitas |
| `hoy()` a las 19:00 con el proceso en `TZ=UTC` | `2026-12-12` | `2026-12-11` |
| `APP_TZ=Marte/Olympus` | La API arrancaba y fallaba después | No arranca: `APP_TZ debe ser una zona horaria IANA válida` |

Fase roja (antes de tocar `src/`): 25 de 33 pruebas nuevas fallaron con `TZ=UTC` y 20 de 33 con `TZ=America/Guayaquil` (por ejemplo `Expected: 201, Received: 422` y `Expected: 3, Received: 2`). Después: todas pasan en las dos zonas.

```powershell
# Las mismas pruebas con dos zonas del proceso (la zona se fija al lanzar Jest)
$env:TZ='UTC'; npx jest tests/shared tests/acceso tests/reporte-asistencia tests/integracion; Remove-Item Env:TZ
$env:TZ='America/Guayaquil'; npx jest tests/shared tests/acceso tests/reporte-asistencia tests/integracion; Remove-Item Env:TZ
```

> El E2E `02-flujo-completo.spec.ts` ya consulta la asistencia de **hoy** (`desde = hasta = hoy`): se quitó el rodeo «hasta = mañana» de la F5 (excepción EX-3 del plan, sección 8.3).

### 3. Casos pendientes del back (F7)

| Caso | Prueba | Resultado |
|---|---|---|
| CP-CLI-08 provincia 00, 25, 29, 31 | `cliente.validaciones.limites.test.js` | 400 `La provincia de la cédula no es válida` |
| CP-CLI-09 tercer dígito 6 y 9 (5 sí es válido) | ídem | 400 `El tercer dígito...` |
| CP-CLI-10 provincia 30 (y límites 01 y 24) | ídem | aceptada |
| CP-CLI-12 correo de 120 (sí) y 121 caracteres (no) | ídem | 400 en 121 |
| CP-MEM-03 precio 1 000 000 / 999 999,99 / 0,01 | `membresia.validaciones.limites.test.js` | 400 / aceptado / aceptado |
| CP-MEM-04 precio `"30"`, `null`, `true` | ídem | 400 |
| CP-MEM-05 duración 0, −1, `"30"` (1 sí) | ídem | 400 |
| CP-MEM-06 nombre `""`, 31 caracteres (30 sí, con espacios alrededor también) | ídem | 400 |
| CP-CLI-20 IB cliente con pagos / solo con accesos | `integridad.integracion.test.js` (pg-mem) | 409 y el cliente sigue existiendo |
| CP-MEM-07 IB `Mensual F7` y `MENSUAL f7` | ídem | 409 |
| CP-MEM-14 IB membresía con pagos | ídem | 409 |
| OWASP API3 `fecha_vencimiento`, `id_pago` y campos extra en `POST /api/pagos` | ídem | se ignoran (vencimiento calculado) |

Hallazgo de herramienta: **pg-mem** detecta la violación de FK al borrar pero lanza el error **sin** el código `23503`, y la API respondía 500 en la prueba. No es un defecto del producto (PostgreSQL real da `23503` y el E2E contra Docker recibe 409); `baseEnMemoriaConCodigos.js` le pone el código real solo en las pruebas.

### 4. Cobertura de back y front (lcov para SonarQube)

```powershell
npm run test:cov                 # Jest: coverage/lcov.info y coverage/lcov-report/index.html
cd frontend; npm run test:cov    # Vitest: frontend/coverage/frontend/lcov.info y index.html
cd ..
```

- Umbral 90 % en las cuatro métricas: `jest.config.js` (back) y `frontend/angular.json` (front). Si baja, el comando termina con error.
- El lcov del front se genera con `["lcov", { "projectRoot": ".." }]`, así sus rutas son `frontend/src/...` (relativas a la raíz, lo que Sonar necesita). Sin eso salían `src/app/...` y Sonar no las encontraba.
- No se agregó ninguna exclusión de cobertura. Las que ya existían: `src/server.js` (back) y `main.ts`, `environments`, `app.config.ts`, `app.routes.ts` y `src/app/testing` (front); `sonar.coverage.exclusions` repite exactamente esas para que Sonar mida lo mismo.

### 5. SonarQube

**Levantarlo** (SonarQube Community 26.9 con PostgreSQL 15, contenedores `sonarqube` y `sonarqube_db` del compose `sonarqube-docker`, en otra carpeta):

```powershell
docker ps --format "{{.Names}} {{.Status}}"     # sonarqube y sonarqube_db deben estar Up
# Si están detenidos, desde la carpeta de su docker-compose:  docker compose up -d
curl.exe -s http://localhost:9000/api/system/status   # {"status":"UP",...}
```

**Token**: el scanner lo lee de la variable `SONAR_TOKEN` (nunca de un archivo):

```powershell
$env:SONAR_TOKEN = '***'     # solo en esta terminal; no lo guardes en el repo
```

Si da `401` o `Not authorized`, el token venció o se revocó: en `http://localhost:9000` → avatar → **My Account → Security** → *Generate Tokens* (tipo *User Token* o *Project Analysis Token* del proyecto `Gimnasio_PruebasSoftware`, con expiración) → copiarlo a `$env:SONAR_TOKEN`. El valor solo se muestra una vez.

**Analizar** (después de generar las dos coberturas):

```powershell
sonar-scanner "-Dsonar.host.url=http://localhost:9000"
# sonar-scanner 8.1 está en C:\sonar-scanner-8.1.0.6389-windows-x64\bin (en el PATH)
```

`sonar-project.properties` define: `sonar.sources=src,frontend/src`, `sonar.tests=tests,frontend/src` con `sonar.test.inclusions` (los `*.spec.ts` y `src/app/testing` cuentan como pruebas y se excluyen del código), los dos `lcov` en `sonar.javascript.lcov.reportPaths`, exclusiones de `node_modules`, `dist`, `.angular`, `coverage`, `e2e`, `pruebas`, reportes generados y `*.config.*`, y los `tsconfig` del front.

**Consultar por API** sin imprimir el token (PowerShell):

```powershell
$cab = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$($env:SONAR_TOKEN):")) }
$k = 'Gimnasio_PruebasSoftware'
(Invoke-RestMethod "http://localhost:9000/api/qualitygates/project_status?projectKey=$k" -Headers $cab).projectStatus
(Invoke-RestMethod "http://localhost:9000/api/measures/component?component=$k&metricKeys=coverage,bugs,vulnerabilities,security_hotspots,code_smells,duplicated_lines_density" -Headers $cab).component.measures
(Invoke-RestMethod "http://localhost:9000/api/measures/component?component=${k}:frontend/src&metricKeys=coverage" -Headers $cab).component.measures
```

**Leer el dashboard**:

| Métrica | Qué es | Valor (2026-12-12) |
|---|---|---|
| **Quality Gate** (*Sonar way*) | Semáforo del código **nuevo**: cobertura ≥ 80 %, duplicación ≤ 3 %, 0 issues nuevos, hotspots revisados. OK = se puede integrar | OK |
| Coverage | Líneas y ramas ejecutadas por las pruebas (de los dos lcov) | 98,7 % |
| Bugs (*Reliability*) | Código que probablemente falla en ejecución | 0 (A) |
| Vulnerabilities (*Security*) | Debilidades explotables | 0 (A) |
| Security Hotspots | Código sensible que una persona debe revisar (no siempre es un fallo) | 0 |
| Code Smells (*Maintainability*) | Problemas de mantenibilidad o accesibilidad | 0 (de 12 en el primer análisis) |
| Duplications | % de líneas repetidas en bloques | 0,5 % |

Pestañas útiles: *Overall Code* (todo el proyecto) frente a *New Code* (lo que evalúa el gate); *Code* → carpetas `src` y `frontend/src` para ver la cobertura de cada lado; *Issues* para la lista con regla y línea.

**Hallazgos de esta fase**: el primer análisis con el front dio 12 code smells. 11 eran `Web:S6819` (*usar `<output>` en lugar de `role="status"`*): se corrigieron con TDD (prueba nueva en rojo, `<output>` en las plantillas). Los 2 restantes solo se corregían editando pruebas existentes y se resolvieron con las **excepciones autorizadas** del plan (sección 8.3): `typescript:S5976` en `core/http/mensaje-error.spec.ts` (EX-1: 4 casos en un `it.each`) y `Web:S6822` en `layout/shell/shell.html` (EX-2: sin `role="status"` redundante; `shell.spec.ts` comprueba `tagName === 'OUTPUT'`). Resultado: 0 issues y gate OK.

### 6. CI de GitHub (`.github/workflows/ci.yml`)

| Job | Pasos | Falla si |
|---|---|---|
| `back` | `npm ci` → `npm run lint` → `npx jest` con `TZ=America/Guayaquil` → `npm run test:cov` con `TZ=UTC` → artefacto `cobertura-back` (siempre) | lint con errores, una prueba falla o la cobertura < 90 % |
| `front` | `npm ci` (en `frontend`) → `npm run lint` (ng lint) → `npm run test:cov` (Vitest) → `npm run build` → artefacto `cobertura-front` | ídem en el front, o el build falla |
| `e2e` (después de los dos) | Postgres 16 como *service container* → `schema.sql` + migraciones 001 y 002 con `psql` → `npm run seed:admin` → `npx playwright install --with-deps chromium firefox` → API y `ng serve` en segundo plano → `npm run e2e` → artefacto `reporte-playwright` con `if: always()` | alguna prueba E2E falla o quedan datos E2E |

- Secretos (*Settings → Secrets and variables → Actions*): `E2E_POSTGRES_PASSWORD` (solo letras y números, va dentro de `DATABASE_URL`) y `E2E_ADMIN_PASSWORD`. Variable opcional `E2E_ADMIN_EMAIL`. `JWT_SECRET` se genera al azar en cada ejecución y se enmascara. El archivo no tiene ningún valor real.
- **El lint del back no entra en `frontend/`, `e2e/` ni `pruebas/`** (ignores globales en `eslint.config.js` de la raíz). ESLint 10 usa la config más cercana a cada archivo: al entrar en `frontend/` cargaba su `eslint.config.js`, que requiere `typescript-eslint`, instalado solo en `frontend/node_modules`. En el job `back` (que solo instala la raíz) fallaba con `Cannot find module 'typescript-eslint'`; en local pasaba porque esa carpeta existe. El front se revisa con `ng lint` en su propio job. También se excluye `docs/`: `docs/exposicion/exportar-pdf.js` es un script auxiliar de la presentación con código que corre en el navegador (`document`) y mensajes de consola, no código del back.
- El job `e2e` usa `TZ=America/Guayaquil` y `APP_TZ=America/Guayaquil` para que navegador, helpers de Node y API compartan el mismo «hoy».
- **JMeter y ZAP no van en el CI**: son pruebas largas (5 a 20 min por perfil), sus números solo valen en una máquina estable y el escaneo activo ataca la API a propósito. Se ejecutan a demanda con `pruebas/jmeter/scripts/ejecutar-perfil.ps1` y `pruebas/zap/scripts/ejecutar-zap.ps1`.
- Validación local: el YAML se cargó con `js-yaml` y se comprobó que cada `npm run` del archivo existe en el `package.json` correspondiente. GitHub Actions no se puede ejecutar en local.

**Qué queda por comprobar en GitHub** (primer *push*):
1. Crear los dos secretos antes de que corra el job `e2e` (sin ellos, el *service container* no arranca o el paso *Comprobar secretos* falla).
2. Que `npm ci` del front resuelva con `cache-dependency-path: frontend/package-lock.json`.
3. Que `ng serve` levante en menos de 3 min en el runner y que Playwright reutilice los servidores (`E2E_REUSAR_SERVIDORES=true`).
4. Que `npx playwright install --with-deps` instale Firefox en `ubuntu-latest`.
5. Que el artefacto `reporte-playwright` aparezca en la ejecución aunque falle una prueba.

### 7. Resultados de referencia (2026-12-12, Windows 11, Node 24.22.2)

| Herramienta | Pruebas | Cobertura (statements / branches / functions / lines) |
|---|---|---|
| Jest (back) | 537 en 63 archivos (465 → 537), con `TZ=UTC` y `TZ=America/Guayaquil` | 98,09 / 96,68 / 97,90 / 98,04 % |
| Vitest (front) | 455 en 36 archivos (444 → 455) | 100 / 100 / 100 / 100 % |
| Playwright | 102/102 (50 por navegador + preparación y limpieza), 0 flaky; FE-01 consulta la asistencia de hoy | — |
| SonarQube | Quality Gate OK, 0 issues | 98,7 % total (back 97,6 %, front 100 %) |

`npm run lint` y `ng lint` sin problemas; `ng build` sin avisos.

### 8. Qué mostrar en la exposición (en orden)

1. El bug de hora: la tabla del punto 2 y, en vivo, `npx jest tests/acceso/acceso.zonaHoraria.test.js` con `TZ=UTC` (relojes a las 18:59, 19:00 y 23:59).
2. `src/shared/fechas.js`: una sola regla (`fechaNegocio` con `APP_TZ`) usada por accesos, pagos y reportes.
3. `npm run test:cov` y `cd frontend; npm run test:cov`: los dos resúmenes ≥ 90 % y el HTML de cobertura.
4. `sonar-scanner` y el dashboard: gate, cobertura de `src` y `frontend/src` por separado, 0 bugs, 0 vulnerabilidades, 0 hotspots; abrir uno de los issues S6819 cerrados y explicar `<output>`.
5. `.github/workflows/ci.yml`: los tres jobs, los secretos y por qué JMeter y ZAP quedan fuera.
6. La matriz de trazabilidad sin casos pendientes sin justificar.

### 9. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| La cobertura del front sale en 0 % en Sonar | Falta generar `frontend/coverage/frontend/lcov.info` antes del scanner, o se quitó `projectRoot` de `angular.json` (las rutas deben empezar con `frontend/src`) |
| `File can't be indexed twice` | Un archivo cae en `sonar.sources` y en `sonar.tests` a la vez: los `*.spec.ts` deben estar en `sonar.exclusions` y en `sonar.test.inclusions` |
| Warning *Missing blame information* | Archivos todavía sin commit; desaparece al hacer commit |
| `APP_TZ debe ser una zona horaria IANA válida` al arrancar | Usa un nombre IANA, por ejemplo `America/Guayaquil` o `UTC` (no `Ecuador/Quito` ni `GMT-5`) |
| En CI falla en un solo navegador un E2E que abre `/pagos/nuevo` y muestra «No hay membresías en el catálogo» | La prueba dependía de una membresía que ya existía en la base local; en el CI la base empieza vacía. Cada prueba debe crear sus datos (`escenario.membresia()`); ver la excepción EX-4 del plan (sección 8.3) |
| En CI la entrada responde 422 en E2E de madrugada | El job debe tener `TZ` y `APP_TZ` iguales (ya están en `ci.yml`) |

---

## Fase 8: informe final

- Informe del parcial con las evidencias de las fases F0 a F7: [`informe-parcial-2.md`](informe-parcial-2.md) (capturas en [`img/`](img/)).
- Guion de la exposición, demo en vivo, plan B, preguntas probables y checklist: [`guia-exposicion.md`](guia-exposicion.md).
- Diapositivas: [`exposicion/presentacion.html`](exposicion/presentacion.html), un solo archivo sin dependencias externas que carga las capturas de [`img/`](img/). Atajos:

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

- Para regenerar el PDF después de editarlas: `node docs/exposicion/exportar-pdf.js`, desde la raíz (usa Playwright y Chromium, ya instalados). Exporta en modo impresión y sin animaciones: 15 páginas de 1920 × 1080, cifras finales y la diapositiva 8 como rejilla de 6 capturas.
