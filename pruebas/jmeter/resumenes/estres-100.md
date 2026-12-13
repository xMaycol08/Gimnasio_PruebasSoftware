# Resumen JMeter: estres-100

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:40:46.010Z a partir de `resultados/estres-100.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 106 | 126.5 s | 18281 | 144.46 req/s | 614.9 ms | 513 ms | 1410 ms | 1613 ms | 1797 ms | 3323 ms | 0.25 % | 0 | 0 | 45 |

## Veredicto: APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error <= 5 % (si no, escalón de quiebre) | 0.25 % | Cumple |
| p95 global <= 2000 ms (si no, escalón de quiebre) | 1613 ms | Cumple |
| Sin respuestas 500 | 0 respuestas 5xx | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-PAG-01 POST /api/pagos | escritura | 1152 | 1378.1 | 1767 | 1842 | 2039 | 3170 | 1.39 | 9.56 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 1116 | 1386.6 | 1761 | 1818 | 2014 | 3323 | 1.25 | 9.26 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 1079 | 1082.3 | 1418 | 1510 | 1718 | 2758 | 0.46 | 8.96 |
| CP-CLI-05 POST /api/clientes | escritura | 1172 | 1071.3 | 1411 | 1467 | 1662 | 2759 | 0.6 | 9.72 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 245 | 201.4 | 1098 | 1197 | 1414 | 1599 | 0 | 2.05 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 1123 | 756 | 1024 | 1062 | 1166 | 2148 | 0.18 | 9.32 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 1024 | 1024 | 1024 | 1024 | 1024 | 0 | 0.98 |
| CP-AUTH-01 POST /api/auth/login | login | 1111 | 487.2 | 634 | 676 | 779 | 1554 | 0 | 9.22 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 628 | 454.7 | 592 | 631 | 684 | 750 | 0 | 5.22 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 624 | 454 | 591 | 628 | 686 | 1518 | 0 | 5.2 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 1156 | 437.1 | 592 | 626 | 681 | 1868 | 0 | 9.6 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 612 | 442.2 | 586 | 626 | 681 | 1769 | 0 | 5.09 |
| CP-PAG-08 GET /api/pagos | lectura | 640 | 446.1 | 594 | 624 | 746 | 803 | 0 | 5.32 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 637 | 451.6 | 585 | 621 | 699 | 1818 | 0 | 5.29 |
| CP-ACC-12 GET /api/accesos | lectura | 636 | 449.1 | 589 | 621 | 705 | 1760 | 0 | 5.29 |
| CP-MEM-01 POST /api/membresias | escritura | 615 | 440 | 589 | 619 | 718 | 1900 | 0 | 5.11 |
| CP-MEM-08 GET /api/membresias | lectura | 642 | 446.1 | 594 | 614 | 720 | 2159 | 0.16 | 5.33 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 633 | 446.3 | 589 | 614 | 682 | 842 | 0 | 5.26 |
| CP-SYS-02 GET /health/db | lectura | 623 | 452.5 | 578 | 614 | 703 | 1577 | 0 | 5.19 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 1087 | 441.8 | 585 | 611 | 703 | 1864 | 0 | 9.03 |
| CP-CLI-01 GET /api/clientes | lectura | 646 | 449.6 | 587 | 605 | 684 | 1909 | 0 | 5.37 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 246 | 97.9 | 491 | 553 | 635 | 786 | 0 | 2.05 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 245 | 86.4 | 473 | 519 | 636 | 683 | 0 | 2.05 |
| CP-SYS-01 GET /health | lectura | 623 | 121.5 | 223 | 279 | 345 | 407 | 0 | 5.21 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 245 | 26.1 | 108 | 192 | 290 | 348 | 0 | 2.05 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 246 | 26.2 | 111 | 191 | 308 | 433 | 0 | 2.05 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 246 | 25.6 | 115 | 180 | 296 | 312 | 0 | 2.05 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 246 | 22.7 | 100 | 179 | 314 | 393 | 0 | 2.05 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 138 | 138 | 138 | 138 | 138 | 0 | 7.25 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 16 | 16 | 16 | 16 | 16 | 0 | 62.5 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 15 | 15 | 15 | 15 | 15 | 0 | 66.67 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 14 | 14 | 14 | 14 | 14 | 0 | 71.43 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 4 | 4 | 4 | 4 | 4 | 0 | 250 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 2 | 2 | 2 | 2 | 2 | 0 | 500 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 16 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 14 |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 7 |
| CP-ACC-02 POST /api/accesos/salida — Lenta (> umbral) con HTTP 200 | 5 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} — Lenta (> umbral) con HTTP 200 | 2 |
| CP-MEM-08 GET /api/membresias — Lenta (> umbral) con HTTP 200 | 1 |
