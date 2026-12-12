# Resultados de rendimiento con Apache JMeter (fase 6)

Corridas reales del plan [`pruebas/jmeter/gimnasio.jmx`](../pruebas/jmeter/gimnasio.jmx) contra el back local (`http://localhost:3000`, `NODE_ENV=production`, `RATE_LIMIT_ENABLED=false`) sobre el PostgreSQL 16 de Docker, el 2026-12-12. Cómo repetirlas: [guía de réplica, fase 6](guia-replica.md#fase-6-estrés-con-jmeter-y-seguridad-con-owasp-zap). Casos y criterios: [plan, sección 5](plan-pruebas-parcial-2.md).

**Entorno**: Windows 11, AMD Ryzen 5 7535HS (12 hilos lógicos), 15,3 GB de RAM, Node v24.22.2, Java 21.0.9, JMeter 5.6.3 (`-Xmx1g`). JMeter, el back y Postgres corren **en la misma máquina**, así que compiten por CPU y memoria: los números son una cota inferior de lo que daría un servidor dedicado.

Los resúmenes completos (por petición, fallos, tramos) están en [`pruebas/jmeter/resumenes/`](../pruebas/jmeter/resumenes/); los `.jtl` y los reportes HTML quedan fuera de git (`pruebas/jmeter/resultados/` y `pruebas/jmeter/reportes/`).

## 1. Resumen por perfil

| Perfil | Hilos (máx.) | Duración | Muestras | Throughput | Media | p90 | p95 | p99 | Error % | 5xx | Veredicto |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Carga (antes de corregir CP-ACC-13) | 56 + 20 carrera | 5 min | 26 042 | 85,07 req/s | 109 ms | 244 ms | 302 ms | 421 ms | 0,01 % | **3** | NO APROBADO |
| **Carga** (después) | 56 + 20 carrera | 5 min | 26 048 | 85,07 req/s | 109 ms | 249 ms | 311 ms | 455 ms | **0 %** | 0 | **APROBADO** |
| Estrés 100 hilos (pool 30) | 106 | 2 min | 18 281 | 144,46 req/s | 615 ms | 1 410 ms | 1 613 ms | 1 797 ms | 0,25 % | 0 | APROBADO |
| Estrés 200 hilos (pool 30) | 206 | 2 min | 25 936 | 204,71 req/s | 841 ms | 1 970 ms | 2 245 ms | 2 642 ms | 9,34 % | 0 | **Punto de quiebre** |
| Estrés 300 hilos (pool 30) | 306 | 2 min | 29 581 | 233,40 req/s | 1 096 ms | 2 325 ms | 2 447 ms | 2 876 ms | 26,06 % | 0 | NO APROBADO |
| Estrés 400 hilos | — | — | — | — | — | — | — | — | — | — | Interrumpido por memoria del equipo; no necesario |
| **Pico** 20 → 300 → 20 (pool 30) | 300 | 4 min | 7 656 | 31,71 req/s | 2 381 ms | 12 791 ms | 19 780 ms | 30 003 ms | 14,93 % | 0 | **NO APROBADO** |

"Error %" cuenta **toda** muestra que falló una aserción: código HTTP inesperado, contenido incorrecto o tiempo mayor que el umbral de la *Duration Assertion* (2 000 ms). En estrés y pico, casi todos los errores son respuestas **correctas pero lentas** (201/200 en más de 2 s) o conexiones que el back no alcanzó a atender. En ninguna corrida hubo un 5xx después de la corrección de CP-ACC-13.

## 2. Carga (uso normal)

Escenario: 35 hilos de recepción (alta de cliente → consulta → pago → vigencia → entrada → historial → salida), 12 de consultas y reportes, 3 de catálogo de membresías, 5 de login, 1 de casos erróneos (401, 400, 409, 404) y 20 hilos que intentan **la misma entrada a la vez** (CP-ACC-13, *Synchronizing Timer*). Pausa aleatoria de 250 a 750 ms, rampa de 30 s, 5 minutos.

| Criterio (plan 5.5) | Antes | Después |
|---|---|---|
| Error total = 0 % | 0,01 % (**3 × HTTP 500** en CP-ACC-13) | **0 %** |
| Throughput ≥ 50 req/s | 85,07 req/s | 85,07 req/s |
| p95 de cada lectura < 500 ms | peor 292 ms (vigencia) | peor 297 ms (vigencia) |
| p95 de cada escritura < 800 ms | peor 408 ms (entrada) | peor 412 ms (entrada) |
| p95 de cada login < 1 000 ms | 271 ms | 275 ms |
| Carrera CP-ACC-13 (20 entradas simultáneas) | 1 × 201, 16 × 409, **3 × 500** | **1 × 201, 19 × 409** |
| tearDown: una sola entrada abierta del cliente | Sí (la base no se corrompió) | Sí |

### Defecto encontrado: carrera de doble entrada (CP-ACC-13)

- **Evidencia**: en el `.jtl` de la carga de antes, 3 de las 20 peticiones simultáneas a `POST /api/accesos/entrada` del mismo cliente respondieron `500 {"error":"Error interno del servidor"}`. El log del back mostraba `duplicate key value violates unique constraint "ux_acceso_un_abierto_por_cliente"` (código `23505`).
- **Causa**: el servicio comprueba "¿ya tiene una entrada abierta?" y luego inserta. Entre ambos pasos otra petición puede insertar. El índice único parcial de la migración 001 impide la segunda entrada abierta, pero el error de unicidad no se traducía y salía como 500.
- **Corrección (TDD)**: primero dos pruebas en [`tests/acceso/acceso.servicio.test.js`](../tests/acceso/acceso.servicio.test.js): un `23505` del repositorio → `ErrorConflicto` 409 "El cliente ya tiene una entrada abierta", y cualquier otro error de la base se propaga sin cambios. Estaban en rojo. Después, el `try/catch` en `registrarEntrada` de [`src/modules/acceso/acceso.servicio.js`](../src/modules/acceso/acceso.servicio.js) y las pruebas pasaron a verde.
- **Después**: carga repetida con el mismo perfil: 0 × 500, 1 × 201 + 19 × 409. La regla de negocio (una sola entrada abierta) ya se cumplía gracias a la base de datos; ahora la API además responde el código correcto.

## 3. Estrés (escalones 100 → 200 → 300)

Mismo plan sin pausas, 70 % recepción, 25 % consultas y 5 % catálogo, más login y errores, 2 minutos por escalón. Punto de quiebre: primer escalón con error > 5 % o p95 > 2 000 ms.

El escalón de **400 hilos** se intentó con el pool en 10, pero el sistema operativo se quedó sin memoria y detuvo los procesos a los ~49 s (en ese momento: 13 470 muestras, 273 req/s, 20,4 % de error). **No hace falta repetirlo**: el punto de quiebre ya estaba en 200 hilos y el escalón de 300 confirma la tendencia.

### Antes y después del tamaño del pool de conexiones

| Escalón | Pool | Muestras | req/s | Media | p95 | p99 | Error % | Lentas (> 2 s) | 5xx |
|---|---|---|---|---|---|---|---|---|---|
| 100 | 10 (antes) | 16 940 | 133,79 | 663 ms | 1 888 ms | 2 067 ms | 1,86 % | 315 | 0 |
| 100 | **30** (después) | 18 281 | **144,46** | 615 ms | **1 613 ms** | 1 797 ms | **0,25 %** | 45 | 0 |
| 200 | 10 (antes) | 24 297 | 191,97 | 898 ms | 2 517 ms | 2 733 ms | 12,78 % | 3 113 | 0 |
| 200 | **30** (después) | 25 936 | **204,71** | 841 ms | **2 245 ms** | 2 642 ms | **9,34 %** | 2 425 | 0 |
| 300 | 10 (antes) | 28 629 | 225,99 | 1 133 ms | 2 587 ms | 2 761 ms | 28,41 % | 8 154 | 0 |
| 300 | **30** (después) | 29 581 | **233,40** | 1 096 ms | **2 447 ms** | 2 876 ms | **26,06 %** | 7 727 | 0 |

Punto de quiebre: **200 hilos** con los dos tamaños de pool. Con el pool en 30, el escalón de 100 pasa con más holgura: error de 1,86 % a 0,25 %, p95 15 % menor y throughput 8 % mayor. En 200 y 300 hilos la mejora es pequeña: entre 3 y 7 % más throughput y entre 5 y 11 % menos de p95.

### Cuello de botella

| Petición (media en ms) | 100 · pool 10 | 100 · pool 30 | 200 · pool 10 | 200 · pool 30 | 300 · pool 30 |
|---|---|---|---|---|---|
| `GET /health` (no toca la base) | 45 | 122 | 28 | 86 | 69 |
| `GET /health/db` (solo `SELECT 1`) | 466 | 453 | 587 | 566 | 703 |
| `POST /api/pagos` (4 consultas en serie) | 1 690 | 1 378 | 2 330 | 2 054 | 2 238 |
| `POST /api/auth/login` (bcrypt) | 476 | 487 | 582 | 593 | 705 |

1. **Espera por una conexión de PostgreSQL.** `GET /health` responde en decenas de ms, pero `GET /health/db`, que solo hace `SELECT 1`, tarda ~450–700 ms. Casi todo ese tiempo es cola esperando una conexión libre del pool o turno en Postgres, que comparte la CPU con JMeter. Las escrituras hacen unas 4 consultas en serie (validar cliente, membresía, pago vigente, insertar), así que pagan esa espera varias veces. Por eso se agregó `DB_POOL_MAX` (ver §5).
2. **Un solo hilo de Node.** Con el pool en 30 la espera por conexión baja un poco, pero `GET /health` sube (45 → 122 ms): ahora el límite es el *event loop*. Cada login ejecuta bcrypt (costo 10, ~64 ms de CPU en JavaScript puro con `bcryptjs`) en ese mismo hilo, y se suma el serializado JSON de listados sin paginación (`GET /api/clientes`, `/api/pagos` y `/api/accesos` devuelven todas las filas, y los reportes cargan todos los pagos activos en memoria).
3. **Una sola máquina.** JMeter (300 hilos), Node y Postgres (Docker) comparten los 12 hilos lógicos y la RAM del portátil. El throughput se aplana (192 → 205 → 233 req/s) mientras los tiempos suben: el sistema está saturado, no roto. No hubo ningún 500 ni se perdió consistencia; las aserciones del tearDown (una sola entrada abierta, `/health/db` 200) pasaron en todos los escalones.

## 4. Pico (20 → 300 → 20 hilos)

Base de 20 recepcionistas con pausas. A los 60 s llegan **280 hilos más en 5 s** (300 en total, el máximo permitido por la memoria del equipo). Cada uno **inicia sesión** y luego crea un cliente, un pago, una entrada y una salida durante 60 s. Después siguen 120 s de recuperación con la base. Pool en 30.

| Tramo | Muestras | req/s | Media | p95 | p99 | Máx. | Error % |
|---|---|---|---|---|---|---|---|
| Base (0–60 s) | 2 187 | 36,49 | 5 ms | 8 ms | 10 ms | 966 ms | 0 % |
| **Pico** (60–120 s) | 1 242 | 17,03 | 14 641 ms | 30 008 ms | 30 015 ms | 30 017 ms | **91,87 %** |
| Recuperación (120–240 s) | 4 227 | 36,50 | 8 ms | 8 ms | 11 ms | 7 317 ms | 0,05 % |
| Recuperación final (últimos 60 s, solo hilos base) | 2 349 | 39,34 | 5 ms | 8 ms | 10 ms | 31 ms | 0 % |

| Criterio | Valor | Resultado |
|---|---|---|
| Error durante el pico ≤ 5 % | 91,87 % | **No cumple** |
| p95 de la recuperación final ≤ p95 de carga + 20 % (≤ 494 ms) | 8 ms | Cumple |
| La base responde al terminar (tearDown `/health/db`) | 200 | Cumple |

**Qué pasó**: los 280 hilos nuevos piden `POST /api/auth/login` casi a la vez. Cada login cuesta ~64 ms de CPU de bcrypt en el único hilo de Node, así que 280 logins son ~18 s de CPU en serie. Mientras tanto el *event loop* no atiende nada más:

- 824 logins respondieron 200, pero tardaron más de 2 s (hasta 27 s).
- 185 conexiones fueron rechazadas (`SocketException`) y 27 agotaron el tiempo de 30 s (`SocketTimeoutException`).
- Los 20 hilos base también lo sufrieron: `POST /api/clientes` tuvo 4,85 % de error y máximos de 30 s.

**Lo bueno**: no hubo ningún 5xx ni datos inconsistentes, y el sistema **se recupera solo y de inmediato**. En cuanto termina la ráfaga, el p95 vuelve a 8 ms, muy por debajo del p95 de la carga.

**Por qué no se corrigió en esta fase** (es un cambio grande y de diseño, no un ajuste):

- En producción el back corre con `RATE_LIMIT_ENABLED=true`: el limitador de login responde 429 de inmediato a una avalancha así, en vez de encolarla. Para medir la capacidad real, esta prueba lo apaga.
- Bajar el costo de bcrypt reduce la seguridad de las contraseñas, así que no corresponde hacerlo sin decisión del equipo.
- Las opciones de fondo son pasar a `bcrypt` nativo, que corre en el *thread pool* de libuv, o a un *worker*, y escalar en horizontal (varias instancias de Node detrás de un balanceador). Además, los clientes reales inician sesión una vez y reutilizan el JWT durante 1 h; aquí cada hilo nuevo inicia sesión a propósito para forzar el peor caso.

Queda como **riesgo documentado** con su recomendación.

## 5. Cambios en el back por la prueba de rendimiento

| Hallazgo | Cambio | Archivo | Prueba (primero en rojo) | Antes → después |
|---|---|---|---|---|
| CP-ACC-13: carrera de doble entrada da 500 | `23505` de la base → `ErrorConflicto` 409 | `src/modules/acceso/acceso.servicio.js` | `tests/acceso/acceso.servicio.test.js` (2 pruebas) | 3 × 500 → 0 × 500 (1 × 201 + 19 × 409) |
| Espera por conexión del pool (tamaño fijo 10 de `pg`) | Variable `DB_POOL_MAX` (1–100, por defecto 10; un valor inválido detiene el arranque) | `src/config/db.js`, `.env.example` | `tests/config/db.pool.test.js` (10 pruebas) | Estrés 100: error 1,86 % → 0,25 %, p95 1 888 → 1 613 ms |

`DB_POOL_MAX` queda en 10 por defecto para no cambiar el comportamiento en Supabase. Su *pooler* limita las conexiones por proyecto, así que el valor de producción se decide según ese límite.

Después de los cambios: Jest **465/465** en 55 suites, cobertura 97,53 % de *statements*, 95,95 % de *branches*, 96,8 % de *functions* y 97,47 % de *lines*; lint del back con 0 problemas; Playwright 102/102 en Chromium y Firefox.

## 6. Limpieza

Cada corrida termina con [`pruebas/jmeter/scripts/limpiar-datos.js`](../pruebas/jmeter/scripts/limpiar-datos.js). El script borra solo lo que JMeter creó: clientes con correo `jm.*@ejemplo.com` y membresías cuyo nombre empieza con `jm `, junto con sus pagos y accesos. No toca al administrador ni la membresía base. Conteo al final de todas las corridas: `cliente 0, membresia 1, pago 0, acceso 0, usuario 1`, el mismo que al inicio. Por ejemplo, en la carga de después se crearon y borraron 2 290 clientes, 753 membresías, 2 280 pagos y 2 271 accesos.
