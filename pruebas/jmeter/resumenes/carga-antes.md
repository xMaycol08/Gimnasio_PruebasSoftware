# Resumen JMeter: carga (antes de corregir CP-ACC-13)

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:05:32.673Z a partir de `resultados/carga.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 56 | 306.1 s | 26042 | 85.07 req/s | 108.9 ms | 89 ms | 244 ms | 302 ms | 421 ms | 967 ms | 0.01 % | 3 | 0 | 0 |

## Veredicto: NO APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error total = 0 % | 0.01 % | **No cumple** |
| Throughput >= 50 req/s | 85.07 req/s | Cumple |
| p95 de cada lectura < 500 ms | peor: 292 ms (CP-PAG-10 GET /api/pagos/vigencia/{id}) | Cumple |
| p95 de cada escritura < 800 ms | peor: 408 ms (CP-ACC-01 POST /api/accesos/entrada) | Cumple |
| p95 de cada login < 1000 ms | peor: 271 ms (CP-AUTH-01 POST /api/auth/login) | Cumple |
| GET /health/db responde 200 al terminar | 0 errores | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 967 | 967 | 967 | 967 | 967 | 0 | 1.03 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 2269 | 155.8 | 344 | 408 | 497 | 740 | 0 | 7.63 |
| CP-PAG-01 POST /api/pagos | escritura | 2279 | 149.2 | 336 | 400 | 514 | 710 | 0 | 7.63 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 76 | 125 | 272 | 361 | 464 | 464 | 0 | 0.26 |
| CP-CLI-05 POST /api/clientes | escritura | 2286 | 136 | 304 | 349 | 453 | 896 | 0 | 7.63 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 2256 | 132.6 | 296 | 342 | 450 | 858 | 0 | 7.6 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 2277 | 113.8 | 249 | 292 | 359 | 554 | 0 | 7.64 |
| CP-AUTH-01 POST /api/auth/login | login | 2210 | 145.3 | 240 | 271 | 339 | 446 | 0 | 7.38 |
| CP-MEM-01 POST /api/membresias | escritura | 746 | 89.5 | 190 | 231 | 303 | 349 | 0 | 2.49 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 588 | 84.3 | 181 | 213 | 274 | 322 | 0 | 1.98 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 586 | 85.6 | 184 | 212 | 315 | 482 | 0 | 1.98 |
| CP-ACC-12 GET /api/accesos | lectura | 589 | 84.9 | 180 | 208 | 275 | 371 | 0 | 1.98 |
| CP-PAG-08 GET /api/pagos | lectura | 590 | 79.8 | 179 | 205 | 279 | 309 | 0 | 1.98 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 585 | 87.3 | 183 | 205 | 285 | 372 | 0 | 1.97 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 2257 | 77.7 | 173 | 203 | 269 | 533 | 0 | 7.6 |
| CP-CLI-01 GET /api/clientes | lectura | 593 | 77.1 | 171 | 201 | 255 | 309 | 0 | 1.98 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 2280 | 75.5 | 169 | 201 | 267 | 573 | 0 | 7.63 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 745 | 73.4 | 159 | 198 | 250 | 286 | 0 | 2.5 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 589 | 76.8 | 174 | 198 | 286 | 342 | 0 | 1.98 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 76 | 66.9 | 174 | 197 | 247 | 247 | 0 | 0.26 |
| CP-SYS-02 GET /health/db | lectura | 583 | 67.7 | 150 | 192 | 249 | 356 | 0 | 1.98 |
| CP-MEM-08 GET /api/membresias | lectura | 592 | 71.3 | 158 | 188 | 237 | 329 | 0 | 1.98 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 76 | 57.1 | 135 | 183 | 250 | 250 | 0 | 0.26 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 76 | 44 | 130 | 171 | 220 | 220 | 0 | 0.26 |
| CP-SYS-01 GET /health | lectura | 583 | 49.2 | 120 | 152 | 191 | 324 | 0 | 1.98 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 76 | 45.5 | 129 | 152 | 185 | 185 | 0 | 0.26 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 76 | 40 | 117 | 144 | 171 | 171 | 0 | 0.26 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 76 | 30 | 85 | 114 | 169 | 169 | 0 | 0.26 |
| CP-ACC-13 POST /api/accesos/entrada simultánea | control | 20 | 66 | 76 | 77 | 78 | 78 | 15 | 246.91 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 10 | 10 | 10 | 10 | 10 | 0 | 100 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 9 | 9 | 9 | 9 | 9 | 0 | 111.11 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 9 | 9 | 9 | 9 | 9 | 0 | 111.11 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 5 | 5 | 5 | 5 | 5 | 0 | 200 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 4 | 4 | 4 | 4 | 4 | 0 | 250 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 1000 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-ACC-13 POST /api/accesos/entrada simultánea — HTTP 500: Se esperaba HTTP 201/409 | 3 |
