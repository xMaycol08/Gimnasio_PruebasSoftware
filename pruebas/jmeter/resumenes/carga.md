# Resumen JMeter: carga

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:13:35.831Z a partir de `resultados/carga.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 56 | 306.2 s | 26048 | 85.07 req/s | 109.1 ms | 86 ms | 249 ms | 311 ms | 455 ms | 1141 ms | 0 % | 0 | 0 | 0 |

## Veredicto: APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error total = 0 % | 0 % | Cumple |
| Throughput >= 50 req/s | 85.07 req/s | Cumple |
| p95 de cada lectura < 500 ms | peor: 297 ms (CP-PAG-10 GET /api/pagos/vigencia/{id}) | Cumple |
| p95 de cada escritura < 800 ms | peor: 412 ms (CP-ACC-01 POST /api/accesos/entrada) | Cumple |
| p95 de cada login < 1000 ms | peor: 275 ms (CP-AUTH-01 POST /api/auth/login) | Cumple |
| GET /health/db responde 200 al terminar | 0 errores | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 942 | 942 | 942 | 942 | 942 | 0 | 1.06 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 75 | 154.2 | 383 | 456 | 517 | 517 | 0 | 0.26 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 2270 | 153.7 | 351 | 412 | 561 | 831 | 0 | 7.62 |
| CP-PAG-01 POST /api/pagos | escritura | 2279 | 151.6 | 349 | 410 | 590 | 1141 | 0 | 7.63 |
| CP-CLI-05 POST /api/clientes | escritura | 2289 | 133.2 | 301 | 362 | 493 | 761 | 0 | 7.65 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 2259 | 132.3 | 296 | 356 | 501 | 697 | 0 | 7.61 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 2276 | 115.7 | 258 | 297 | 384 | 1140 | 0 | 7.63 |
| CP-AUTH-01 POST /api/auth/login | login | 2209 | 145.3 | 239 | 275 | 373 | 565 | 0 | 7.37 |
| CP-MEM-01 POST /api/membresias | escritura | 751 | 91.6 | 190 | 229 | 311 | 550 | 0 | 2.51 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 585 | 92.4 | 194 | 227 | 315 | 380 | 0 | 1.97 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 586 | 92.4 | 189 | 226 | 298 | 391 | 0 | 1.97 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 584 | 88.9 | 188 | 226 | 300 | 455 | 0 | 1.97 |
| CP-CLI-01 GET /api/clientes | lectura | 590 | 78 | 173 | 217 | 314 | 382 | 0 | 1.98 |
| CP-PAG-08 GET /api/pagos | lectura | 590 | 78.1 | 175 | 208 | 301 | 386 | 0 | 1.98 |
| CP-ACC-12 GET /api/accesos | lectura | 587 | 84 | 185 | 208 | 295 | 519 | 0 | 1.97 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 2267 | 76.3 | 171 | 208 | 294 | 429 | 0 | 7.62 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 587 | 77 | 168 | 206 | 285 | 480 | 0 | 1.97 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 2283 | 75.9 | 172 | 205 | 293 | 456 | 0 | 7.64 |
| CP-SYS-02 GET /health/db | lectura | 580 | 70 | 162 | 202 | 293 | 422 | 0 | 1.97 |
| CP-MEM-08 GET /api/membresias | lectura | 590 | 71.9 | 163 | 201 | 285 | 416 | 0 | 1.98 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 748 | 72.5 | 171 | 201 | 285 | 492 | 0 | 2.51 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 75 | 60.7 | 162 | 185 | 269 | 269 | 0 | 0.26 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 75 | 58.7 | 137 | 166 | 465 | 465 | 0 | 0.26 |
| CP-SYS-01 GET /health | lectura | 583 | 41.7 | 98 | 139 | 185 | 247 | 0 | 1.97 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 76 | 40 | 92 | 139 | 195 | 195 | 0 | 0.26 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 75 | 39.2 | 91 | 139 | 180 | 180 | 0 | 0.26 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 76 | 43.9 | 110 | 136 | 147 | 147 | 0 | 0.26 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 76 | 39.3 | 85 | 110 | 223 | 223 | 0 | 0.26 |
| CP-ACC-13 POST /api/accesos/entrada simultánea | control | 20 | 78 | 87 | 93 | 93 | 93 | 0 | 210.53 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 13 | 13 | 13 | 13 | 13 | 0 | 76.92 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 11 | 11 | 11 | 11 | 11 | 0 | 90.91 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 10 | 10 | 10 | 10 | 10 | 0 | 100 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 6 | 6 | 6 | 6 | 6 | 0 | 166.67 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 3 | 3 | 3 | 3 | 3 | 0 | 333.33 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 1000 |

## Fallos más frecuentes

Ninguno.
