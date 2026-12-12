# Resumen JMeter: estres-100 (pool de pg = 10)

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:16:11.806Z a partir de `resultados/estres-100.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 106 | 126.6 s | 16940 | 133.79 req/s | 663.4 ms | 514 ms | 1627 ms | 1888 ms | 2067 ms | 2434 ms | 1.86 % | 0 | 0 | 315 |

## Veredicto: APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error <= 5 % (si no, escalón de quiebre) | 1.86 % | Cumple |
| p95 global <= 2000 ms (si no, escalón de quiebre) | 1888 ms | Cumple |
| Sin respuestas 500 | 0 respuestas 5xx | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 932 | 1721.6 | 2077 | 2130 | 2241 | 2434 | 20.92 | 7.74 |
| CP-PAG-01 POST /api/pagos | escritura | 1065 | 1689.8 | 2013 | 2081 | 2224 | 2274 | 11.27 | 8.84 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 733 | 1261.3 | 1570 | 1621 | 1720 | 1855 | 0 | 6.13 |
| CP-CLI-05 POST /api/clientes | escritura | 1110 | 1284.8 | 1567 | 1616 | 1696 | 1791 | 0 | 9.21 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 255 | 248 | 1363 | 1496 | 1659 | 1699 | 0 | 2.14 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 932 | 876.7 | 1082 | 1124 | 1211 | 1245 | 0 | 7.88 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 1028 | 1028 | 1028 | 1028 | 1028 | 0 | 0.97 |
| CP-AUTH-01 POST /api/auth/login | login | 1137 | 475.7 | 593 | 619 | 686 | 735 | 0 | 9.44 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 616 | 472 | 580 | 606 | 647 | 805 | 0 | 5.13 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 621 | 470.6 | 572 | 600 | 644 | 684 | 0 | 5.16 |
| CP-MEM-01 POST /api/membresias | escritura | 595 | 453.9 | 573 | 598 | 623 | 716 | 0 | 4.95 |
| CP-MEM-08 GET /api/membresias | lectura | 636 | 459.6 | 567 | 596 | 632 | 678 | 0 | 5.29 |
| CP-ACC-12 GET /api/accesos | lectura | 623 | 464.2 | 569 | 595 | 634 | 731 | 0 | 5.2 |
| CP-CLI-01 GET /api/clientes | lectura | 637 | 459.9 | 573 | 594 | 630 | 722 | 0 | 5.3 |
| CP-SYS-02 GET /health/db | lectura | 614 | 466.1 | 565 | 593 | 616 | 640 | 0 | 5.15 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 629 | 461.9 | 570 | 591 | 627 | 683 | 0 | 5.22 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 735 | 449.8 | 563 | 589 | 630 | 640 | 0 | 6.12 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 592 | 456.3 | 569 | 589 | 619 | 657 | 0 | 4.92 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 1070 | 458.4 | 569 | 588 | 631 | 718 | 0 | 8.89 |
| CP-PAG-08 GET /api/pagos | lectura | 632 | 463.1 | 563 | 585 | 621 | 780 | 0 | 5.26 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 623 | 463.6 | 563 | 585 | 627 | 752 | 0 | 5.17 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 255 | 99.1 | 504 | 538 | 598 | 619 | 0 | 2.13 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 255 | 87.4 | 479 | 517 | 571 | 637 | 0 | 2.14 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 326 | 326 | 326 | 326 | 326 | 0 | 3.07 |
| CP-SYS-01 GET /health | lectura | 614 | 45 | 108 | 172 | 207 | 361 | 0 | 5.17 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 256 | 8 | 12 | 91 | 112 | 169 | 0 | 2.14 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 256 | 9.1 | 10 | 91 | 172 | 250 | 0 | 2.14 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 255 | 8.2 | 11 | 88 | 117 | 202 | 0 | 2.13 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 255 | 7.5 | 9 | 16 | 166 | 211 | 0 | 2.14 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 15 | 15 | 15 | 15 | 15 | 0 | 66.67 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 9 | 9 | 9 | 9 | 9 | 0 | 111.11 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 7 | 7 | 7 | 7 | 7 | 0 | 142.86 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 6 | 6 | 6 | 6 | 6 | 0 | 166.67 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 3 | 3 | 3 | 3 | 3 | 0 | 333.33 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 195 |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 120 |
