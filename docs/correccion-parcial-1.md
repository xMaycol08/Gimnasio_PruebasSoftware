# Corrección del primer parcial

Rama: `fix/correccion-parcial-1`. Objetivo: dejar el proyecto sin defectos conocidos, con todas las pruebas contando para la cobertura y con umbral del 90 % antes de empezar el segundo parcial.

## Resumen ANTES / DESPUÉS

### Pruebas

| | ANTES | DESPUÉS |
|---|---|---|
| `npm run test:cov`: suites | 16 (10 pasan, 6 fallan) | 38 (38 pasan) |
| `npm run test:cov`: pruebas | 175 (158 pasan, 17 fallan) | 359 (359 pasan) |
| `npm run test:completo`: pruebas | 338 (321 pasan, 17 fallan) | 359 (359 pasan) |
| Pruebas fuera de la ejecución normal (`fueraDeCobertura`) | 163 en 18 archivos | 0 |
| Exit code de `npm run test:cov` | 1 | 0 |
| `TZ=America/Guayaquil` / `TZ=UTC` | no verificado | 359/359 en ambas |
| `npm run lint` | sin errores | sin errores |

Pruebas nuevas: 10 recuperadas de `355d0b4`, 7 del manejador de errores y 4 de zona horaria (338 + 21 = 359).

### Cobertura (Jest, global)

| Métrica | ANTES (umbral 70) | DESPUÉS (umbral 90) |
|---|---|---|
| Statements | 70.52 % (512/726) | 96.86 % (711/734) |
| Branches | 70.20 % (238/339) | 94.79 % (328/346) |
| Functions | 70.51 % (110/156) | 96.17 % (151/157) |
| Lines | 70.63 % (498/705) | 96.77 % (690/713) |

### Defectos intencionales

| Módulo | Defecto | ANTES | DESPUÉS |
|---|---|---|---|
| Pagos | Día del vencimiento no vigente | abierto | corregido (`<=`) |
| Pagos | Pagos PENDIENTE/ANULADO dan vigencia | abierto | corregido (`estado === 'PAGADO'`) |
| Clientes | Cédula de 9 u 11 dígitos aceptada | abierto | corregido (`/^\d{10}$/`) |
| Clientes | Email duplicado con otra capitalización | abierto | corregido (`LOWER(email) = LOWER($1)`) |
| Membresías | Precio 0 aceptado | abierto | corregido (`precio <= 0` se rechaza) |
| Membresías | Nombre sin normalizar | abierto | corregido (`toLowerCase()`) |
| Accesos | Doble entrada abierta | abierto | corregido (`buscarAbiertoPorCliente` → 409) |
| Accesos | Permanencia en horas | abierto | corregido (`/ (1000 * 60)`) |

Detalle de cada uno en la sección «Corrección (parcial 1)» de `docs/tareas/defectos-*.md`.

### Defectos adicionales (no intencionales)

| Problema | ANTES | DESPUÉS |
|---|---|---|
| CHECK (23514) o texto demasiado largo (22001) desde PostgreSQL | HTTP 500 | HTTP 400, traducido en `src/shared/manejadorErrores.js` |
| `Date` enviado a una columna `TIMESTAMP` | se guardaba en hora local (desfase de 5 h en Ecuador) | se envía como ISO UTC en `src/config/db.js` |
| Reporte de cobertura en CI cuando fallan las pruebas | no se subía | se sube siempre (`if: always()`) |

### Postman

| | ANTES | DESPUÉS |
|---|---|---|
| Colección de Accesos | dependía de `idCliente=1` fijo y de datos previos | autónoma: crea membresía, cliente y pago propios (17 peticiones) |
| Servidor sin Supabase para correr colecciones | no existía | `npm run start:memoria` (pg-mem con `database/schema.sql`) |
| Corrida de las 7 colecciones con newman (contra `npm run start:memoria`) | no registrada; con las correcciones, membresias daba 2 fallos | **0 fallos en dos rondas seguidas** sobre el mismo servidor: 85 peticiones y 158 aserciones por ronda |

Resultado por colección (newman 6.2.3, igual en las dos rondas):

| Colección | Peticiones | Aserciones | Fallos |
|---|---|---|---|
| 00-base | 2 | 4 | 0 |
| 05-flujo-completo | 11 | 20 | 0 |
| accesos | 17 | 33 | 0 |
| clientes | 9 | 13 | 0 |
| membresias | 12 | 20 | 0 |
| pagos | 22 | 43 | 0 |
| reportes | 12 | 25 | 0 |
| **Total** | **85** | **158** | **0** |

En la primera corrida, membresias daba 2 fallos por una sola causa: la aserción de «1. Crear Semanal» esperaba `'Semanal'` (el comportamiento defectuoso) y la API ahora devuelve el nombre en minúsculas. Como esa aserción fallaba, no se guardaba `idMembresiaSemanal` y el DELETE de la petición 11 daba 404. Se cambió solo esa aserción a `'semanal'`, con aprobación del equipo, igual que en la prueba de Jest.

Para repetir la corrida (dos veces seguidas, deben quedar con 0 fallos):

```powershell
npm run start:memoria   # en otra terminal
foreach ($c in Get-ChildItem docs/postman/*.postman_collection.json) {
  npx newman run $c.FullName -e docs/postman/gimnasio.postman_environment.json
}
```

### SonarQube (servidor local)

| Medida | ANTES (último análisis, 2026-10-28) | DESPUÉS (2026-12-12) |
|---|---|---|
| Cobertura | 90.1 % | 95.7 % (líneas 96.2 %, ramas 94.8 %) |
| Bugs | 0 | 0 |
| Vulnerabilidades | 0 | 0 |
| Code smells | 5 | 0 |
| Security hotspots | – | 0 |
| Duplicación | – | 0.0 % |
| Issues abiertos | – | 0 |
| Quality Gate | – | OK (cobertura nueva 95.9 %, 0 violaciones nuevas) |

El «ANTES» es el último análisis guardado en el servidor; no se analizó de nuevo el commit de partida.

## Cambios por archivo

### Código

| Archivo | Cambio |
|---|---|
| `src/modules/pago/pago.vigencia.js` | `esVigente` exige `estado === 'PAGADO'` y usa `<=` en el vencimiento |
| `src/modules/cliente/cliente.validaciones.js` | Cédula con exactamente 10 dígitos |
| `src/modules/cliente/cliente.repositorio.js` | `buscarPorEmail` compara con `LOWER()` |
| `src/modules/membresia/membresia.validaciones.js` | Rechaza precio 0 y pasa el nombre a minúsculas |
| `src/modules/acceso/acceso.servicio.js` | `registrarEntrada` rechaza la doble entrada con 409 |
| `src/modules/acceso/acceso.permanencia.js` | Permanencia en minutos |
| `src/shared/manejadorErrores.js` | Traduce 23514 y 22001 a 400 |
| `src/config/db.js` | Envía los `Date` como ISO UTC |
| `scripts/servidor-memoria.js` (nuevo) | API sobre pg-mem para Postman/newman |
| `package.json` | Script `start:memoria` |

### Pruebas

| Archivo | Cambio |
|---|---|
| `tests/membresia/membresia.servicio.recuperados.test.js` (nuevo) | 7 pruebas recuperadas de `355d0b4` |
| `tests/membresia/membresia.router.recuperados.test.js` (nuevo) | 3 pruebas recuperadas de `355d0b4` |
| `tests/shared/manejadorErrores.test.js` (nuevo) | 7 pruebas del manejador (23514, 22001, 500, ErrorApp, JSON, 404) |
| `tests/config/db.zonaHoraria.test.js` (nuevo) | 4 pruebas de zona horaria; pasan con `TZ=America/Guayaquil` y `TZ=UTC` |
| `tests/membresia/membresia.validaciones.test.js` | **Única prueba existente modificada**: `'Mensual'` → `'mensual'`, porque validaba el defecto y contradecía la prueba que lo detecta (aprobado) |

Nota: el commit `355d0b4` tenía 10 pruebas nuevas, no 12. El resto de su diff era la misma corrección de validaciones (ya aplicada) y la eliminación de dos comentarios.

### Configuración y CI

| Archivo | Cambio |
|---|---|
| `jest.config.js` | Sin `fueraDeCobertura`; umbral 90 en las cuatro métricas |
| `.github/workflows/ci.yml` | `if: always()` al subir la cobertura; el nombre del paso dice 90 % |
| `.gitignore` | `reporte-verificacion/` (`coverage/` y `.scannerwork/` ya estaban) |
| `eslint.config.js` | Ignora `reporte-verificacion/` |
| `sonar-project.properties` | `sonar.exclusions` con `.scannerwork/**` y `reporte-verificacion/**` |

### Documentación y base de datos

| Archivo | Cambio |
|---|---|
| `docs/correccion-parcial-1.md` (nuevo) | Este documento |
| `docs/tareas/defectos-*.md` (4) | Sección «Corrección (parcial 1)» |
| `docs/postman/accesos.postman_collection.json` | Colección autónoma |
| `docs/postman/membresias.postman_collection.json` | Aserción de «Crear Semanal»: `'Semanal'` → `'semanal'` (validaba el defecto; aprobado) |
| `database/migraciones/001-integridad.sql` (nuevo, **no aplicado**) | CHECK de dígitos en cédula y teléfono, nombres no vacíos, únicos sin distinguir mayúsculas en email y nombre de membresía, y una sola entrada abierta por cliente |

## Pendientes

- Si se aplica `001-integridad.sql`: el índice de una sola entrada abierta devuelve 23505 en una carrera, y `acceso.servicio.js` todavía no lo traduce a 409.
