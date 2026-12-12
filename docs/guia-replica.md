# Guía de réplica: segundo parcial

Paso a paso para repetir, verificar y exponer el trabajo del segundo parcial en otro equipo. Los comandos son de **PowerShell** (Windows) y se ejecutan desde la raíz del repositorio salvo que se indique otra cosa.

> **Secretos:** esta guía nunca muestra valores reales. Donde aparece `***`, va un valor que solo existe en tu `.env` local, que no se sube a Git.

Fases: [2 (back)](#fase-2-back-end-con-jwt-seguridad-y-postgresql-en-docker) · [3 (front)](#fase-3-front-end-angular-con-vitest-tdd)

Documentos relacionados: [`plan-pruebas-parcial-2.md`](plan-pruebas-parcial-2.md) · [`matriz-trazabilidad.md`](matriz-trazabilidad.md) · [`estrategia-tdd-front.md`](estrategia-tdd-front.md)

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
| `DB_SSL` | `false` | `false` con Docker, `true` con Supabase |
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
# o, sin Docker ni Supabase:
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

1. **Docker**: `docker compose ps` (healthy) y `\dt` con las 5 tablas. Explicar por qué el puerto es 5433 y por qué Supabase queda solo para producción.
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

Login JWT, layout, clientes y membresías en `frontend/`, conectado a la API real. Pagos, accesos y reportes aparecen en el menú como *Próximamente* (fase 4).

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

## Fases siguientes

### Front: pagos, accesos y reportes (fase 4)
_Pendiente._

### E2E con Playwright (Chromium y Firefox)
_Pendiente._

### Pruebas de estrés con JMeter
_Pendiente._

### Pruebas de seguridad con OWASP ZAP
_Pendiente._

### SonarQube y quality gate
_Pendiente._
