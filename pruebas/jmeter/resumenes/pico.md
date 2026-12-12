# Resumen JMeter: pico

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:50:18.475Z a partir de `resultados/pico.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 300 | 241.4 s | 7656 | 31.71 req/s | 2381 ms | 5 ms | 12791 ms | 19780 ms | 30003 ms | 30017 ms | 14.93 % | 0 | 284 | 1143 |

## Veredicto: NO APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error durante el pico <= 5 % | 91.87 % | **No cumple** |
| p95 en los últimos 60 s de recuperación <= p95 de carga + 20 % | 8 ms (carga: 412 ms, límite 494 ms) | Cumple |
| La base responde al terminar (tearDown /health/db) |  | Cumple |

## Tramos del pico

| Tramo | Muestras | req/s | Media | p95 | p99 | Máx. | Error % |
| --- | --- | --- | --- | --- | --- | --- | --- |
| base | 2187 | 36.49 | 5.2 | 8 | 10 | 966 | 0 |
| pico | 1242 | 17.03 | 14640.7 | 30008 | 30015 | 30017 | 91.87 |
| recuperacion | 4227 | 36.5 | 8 | 8 | 11 | 7317 | 0.05 |
| recuperacionFinal | 2349 | 39.34 | 4.6 | 8 | 10 | 31 | 0 |

`recuperacionFinal` = últimos 60 s, solo peticiones de los 20 hilos base (mismo escenario que la carga).

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [pico] CP-CLI-05 POST /api/clientes | escritura | 72 | 24899.6 | 30015 | 30016 | 30016 | 30016 | 100 | 1.02 |
| [pico] CP-AUTH-01 POST /api/auth/login | login | 1036 | 14490.4 | 23926 | 27590 | 30014 | 30016 | 97.2 | 14.51 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 966 | 966 | 966 | 966 | 966 | 0 | 1.04 |
| CP-CLI-05 POST /api/clientes | escritura | 990 | 1056.3 | 8 | 26 | 30006 | 30017 | 4.85 | 4.13 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 10 | 10 | 10 | 10 | 10 | 0 | 100 |
| CP-PAG-01 POST /api/pagos | escritura | 935 | 124.6 | 8 | 10 | 14 | 30016 | 0.43 | 3.92 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 9 | 9 | 9 | 9 | 9 | 0 | 111.11 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 924 | 124.8 | 8 | 9 | 18 | 30015 | 0.54 | 3.89 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 8 | 8 | 8 | 8 | 8 | 0 | 125 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 911 | 57.2 | 7 | 8 | 12 | 30015 | 0.33 | 3.85 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 928 | 36.3 | 4 | 5 | 7 | 30015 | 0.11 | 3.9 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 938 | 3.3 | 3 | 4 | 5 | 343 | 0 | 3.93 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 916 | 62.2 | 3 | 4 | 5 | 18186 | 0.33 | 3.86 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 3 | 3 | 3 | 3 | 3 | 0 | 333.33 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 3 | 3 | 3 | 3 | 3 | 0 | 333.33 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| [pico] CP-AUTH-01 POST /api/auth/login — Lenta (> umbral) con HTTP 200 | 795 |
| [pico] CP-AUTH-01 POST /api/auth/login — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketException | 185 |
| [pico] CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketTimeoutException | 36 |
| [pico] CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 29 |
| [pico] CP-AUTH-01 POST /api/auth/login — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketTimeoutException | 27 |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 26 |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketTimeoutException | 20 |
| [pico] CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketException | 7 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} — Lenta (> umbral) con HTTP 200 | 3 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketTimeoutException | 3 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 2 |
| CP-ACC-02 POST /api/accesos/salida — Lenta (> umbral) con HTTP 200 | 2 |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 2 |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketException | 2 |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP Non HTTP response code: java.net.SocketTimeoutException | 2 |
