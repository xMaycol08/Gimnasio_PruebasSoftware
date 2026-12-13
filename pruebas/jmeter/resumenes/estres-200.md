# Resumen JMeter: estres-200

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:43:13.192Z a partir de `resultados/estres-200.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 206 | 126.7 s | 25936 | 204.71 req/s | 841 ms | 641 ms | 1970 ms | 2245 ms | 2642 ms | 3149 ms | 9.34 % | 0 | 0 | 2425 |

## Veredicto: NO APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error <= 5 % (si no, escalón de quiebre) | 9.34 % | **No cumple** |
| p95 global <= 2000 ms (si no, escalón de quiebre) | 2245 ms | **No cumple** |
| Sin respuestas 500 | 0 respuestas 5xx | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-PAG-01 POST /api/pagos | escritura | 2681 | 2054.3 | 2625 | 2698 | 2904 | 3149 | 67.81 | 22.18 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 815 | 1585.5 | 2341 | 2442 | 2682 | 2709 | 34.36 | 7.8 |
| CP-CLI-05 POST /api/clientes | escritura | 3092 | 1604.1 | 2008 | 2106 | 2265 | 2715 | 10.41 | 25.58 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 535 | 1065.9 | 1701 | 1805 | 1852 | 2077 | 0.37 | 8.64 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 242 | 239.8 | 1480 | 1740 | 2003 | 2055 | 0 | 2.03 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 815 | 814.4 | 1198 | 1253 | 1352 | 1470 | 0 | 7.98 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 1026 | 1026 | 1026 | 1026 | 1026 | 0 | 0.97 |
| CP-AUTH-01 POST /api/auth/login | login | 914 | 592.9 | 784 | 847 | 941 | 1134 | 0 | 7.57 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 1003 | 573.4 | 744 | 800 | 850 | 1213 | 0 | 8.32 |
| CP-PAG-08 GET /api/pagos | lectura | 1033 | 564.2 | 741 | 797 | 846 | 965 | 0 | 8.57 |
| CP-CLI-01 GET /api/clientes | lectura | 1044 | 561.6 | 743 | 795 | 840 | 926 | 0 | 8.65 |
| CP-ACC-12 GET /api/accesos | lectura | 1023 | 563.7 | 742 | 790 | 854 | 943 | 0 | 8.47 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 1011 | 569.4 | 742 | 790 | 856 | 1026 | 0 | 8.38 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 958 | 555.5 | 747 | 790 | 841 | 957 | 0 | 7.95 |
| CP-MEM-08 GET /api/membresias | lectura | 1039 | 558.2 | 737 | 789 | 849 | 1531 | 0 | 8.61 |
| CP-SYS-02 GET /health/db | lectura | 998 | 565.8 | 739 | 787 | 836 | 1027 | 0 | 8.28 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 1027 | 563.5 | 738 | 786 | 849 | 983 | 0 | 8.52 |
| CP-MEM-01 POST /api/membresias | escritura | 966 | 554.5 | 739 | 785 | 847 | 1252 | 0 | 8.01 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 1016 | 567.5 | 741 | 783 | 847 | 960 | 0 | 8.43 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 2727 | 583.3 | 739 | 774 | 846 | 1273 | 0 | 22.56 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 535 | 401.7 | 635 | 696 | 730 | 1220 | 0 | 8.88 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 242 | 93.4 | 575 | 666 | 788 | 838 | 0 | 2.03 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 243 | 98.7 | 539 | 617 | 792 | 825 | 0 | 2.03 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 347 | 347 | 347 | 347 | 347 | 0 | 2.88 |
| CP-SYS-01 GET /health | lectura | 999 | 85.7 | 199 | 238 | 303 | 377 | 0 | 8.32 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 243 | 18.1 | 36 | 120 | 300 | 321 | 0 | 2.03 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 243 | 14.7 | 33 | 115 | 217 | 289 | 0 | 2.03 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 242 | 13.2 | 29 | 110 | 183 | 288 | 0 | 2.03 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 243 | 14.1 | 37 | 109 | 217 | 267 | 0 | 2.03 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 10 | 10 | 10 | 10 | 10 | 0 | 100 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 8 | 8 | 8 | 8 | 8 | 0 | 125 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 6 | 6 | 6 | 6 | 6 | 0 | 166.67 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 5 | 5 | 5 | 5 | 5 | 0 | 200 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 2 | 2 | 2 | 2 | 2 | 0 | 500 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 1818 |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 322 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 280 |
| CP-ACC-02 POST /api/accesos/salida — Lenta (> umbral) con HTTP 200 | 2 |
