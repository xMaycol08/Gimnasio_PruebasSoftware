# Guía de réplica: segundo parcial

Paso a paso para repetir, verificar y exponer el trabajo del segundo parcial en otro equipo. Los comandos son de **PowerShell** (Windows) y se ejecutan desde la raíz del repositorio salvo que se indique otra cosa.

> **Secretos:** esta guía nunca muestra valores reales. Donde aparece `***`, va un valor que solo existe en tu `.env` local, que no se sube a Git.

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

## Fase 3 en adelante

### Front-end Angular con Vitest (TDD)
_Pendiente._

### E2E con Playwright (Chromium y Firefox)
_Pendiente._

### Pruebas de estrés con JMeter
_Pendiente._

### Pruebas de seguridad con OWASP ZAP
_Pendiente._

### SonarQube y quality gate
_Pendiente._
