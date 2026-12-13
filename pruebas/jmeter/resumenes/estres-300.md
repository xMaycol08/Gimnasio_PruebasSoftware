# Resumen JMeter: estres-300

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:45:40.884Z a partir de `resultados/estres-300.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 306 | 126.7 s | 29581 | 233.4 req/s | 1096.4 ms | 798 ms | 2325 ms | 2447 ms | 2876 ms | 3303 ms | 26.06 % | 0 | 0 | 7727 |

## Veredicto: NO APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error <= 5 % (si no, escalón de quiebre) | 26.06 % | **No cumple** |
| p95 global <= 2000 ms (si no, escalón de quiebre) | 2447 ms | **No cumple** |
| Sin respuestas 500 | 0 respuestas 5xx | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-PAG-01 POST /api/pagos | escritura | 1417 | 2238.1 | 3037 | 3128 | 3280 | 3303 | 71.28 | 15.69 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 407 | 1153.4 | 2149 | 2519 | 2778 | 2837 | 17.44 | 13.96 |
| CP-CLI-05 POST /api/clientes | escritura | 8112 | 2117.4 | 2408 | 2469 | 2585 | 2871 | 81.66 | 66.95 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 234 | 256.9 | 1824 | 2112 | 2274 | 2367 | 0 | 1.96 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 336 | 795.6 | 1513 | 1603 | 1717 | 2132 | 0.89 | 12.28 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 407 | 563.1 | 1070 | 1170 | 1382 | 1456 | 0 | 15.31 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 1016 | 1016 | 1016 | 1016 | 1016 | 0 | 0.98 |
| CP-AUTH-01 POST /api/auth/login | login | 769 | 704.8 | 904 | 937 | 1021 | 1247 | 0 | 6.37 |
| CP-CLI-01 GET /api/clientes | lectura | 1276 | 692.7 | 879 | 914 | 991 | 1079 | 0 | 10.56 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 1219 | 709 | 878 | 908 | 984 | 1062 | 0 | 10.09 |
| CP-ACC-12 GET /api/accesos | lectura | 1246 | 699.2 | 881 | 906 | 992 | 1042 | 0 | 10.33 |
| CP-PAG-08 GET /api/pagos | lectura | 1261 | 696 | 874 | 903 | 978 | 1040 | 0 | 10.43 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 1235 | 703.1 | 872 | 903 | 992 | 1090 | 0 | 10.22 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 1227 | 707.2 | 873 | 902 | 992 | 1101 | 0 | 10.15 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 1253 | 695.8 | 873 | 900 | 985 | 1074 | 0 | 10.38 |
| CP-MEM-01 POST /api/membresias | escritura | 1167 | 686.8 | 874 | 900 | 981 | 1064 | 0 | 9.66 |
| CP-MEM-08 GET /api/membresias | lectura | 1270 | 692.6 | 868 | 896 | 982 | 1039 | 0 | 10.51 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 1157 | 686.2 | 872 | 896 | 987 | 1070 | 0 | 9.59 |
| CP-SYS-02 GET /health/db | lectura | 1210 | 703.1 | 866 | 893 | 985 | 1039 | 0 | 10.02 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 1417 | 596 | 815 | 858 | 920 | 1095 | 0 | 16.27 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 235 | 107 | 682 | 815 | 863 | 897 | 0 | 1.97 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 234 | 95.8 | 571 | 798 | 864 | 936 | 0 | 1.97 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 336 | 291.6 | 537 | 588 | 644 | 694 | 0 | 13.29 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 372 | 372 | 372 | 372 | 372 | 0 | 2.69 |
| CP-SYS-01 GET /health | lectura | 1210 | 68.7 | 138 | 195 | 231 | 289 | 0 | 10.09 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 235 | 16.1 | 37 | 127 | 218 | 238 | 0 | 1.96 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 235 | 11.1 | 28 | 114 | 137 | 187 | 0 | 1.97 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 234 | 11.4 | 28 | 110 | 142 | 204 | 0 | 1.97 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 235 | 10.3 | 27 | 107 | 153 | 214 | 0 | 1.97 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 10 | 10 | 10 | 10 | 10 | 0 | 100 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 8 | 8 | 8 | 8 | 8 | 0 | 125 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 7 | 7 | 7 | 7 | 7 | 0 | 142.86 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 4 | 4 | 4 | 4 | 4 | 0 | 250 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 2 | 2 | 2 | 2 | 2 | 0 | 500 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 6624 |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 1010 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 71 |
| CP-ACC-02 POST /api/accesos/salida — Lenta (> umbral) con HTTP 200 | 3 |
