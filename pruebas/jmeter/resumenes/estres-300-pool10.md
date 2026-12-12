# Resumen JMeter: estres-300 (pool de pg = 10)

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:20:58.625Z a partir de `resultados/estres-300.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 306 | 126.7 s | 28629 | 225.99 req/s | 1132.7 ms | 805 ms | 2428 ms | 2587 ms | 2761 ms | 3547 ms | 28.41 % | 0 | 0 | 8154 |

## Veredicto: NO APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error <= 5 % (si no, escalón de quiebre) | 28.41 % | **No cumple** |
| p95 global <= 2000 ms (si no, escalón de quiebre) | 2587 ms | **No cumple** |
| Sin respuestas 500 | 0 respuestas 5xx | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-PAG-01 POST /api/pagos | escritura | 892 | 2099.5 | 2916 | 3093 | 3412 | 3547 | 63.79 | 7.4 |
| CP-CLI-05 POST /api/clientes | escritura | 8481 | 2245.1 | 2603 | 2653 | 2736 | 2826 | 88.69 | 70 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 323 | 1153.3 | 2194 | 2394 | 2431 | 2478 | 13.31 | 13.47 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 227 | 290.2 | 1931 | 2287 | 2534 | 2630 | 0 | 1.9 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 280 | 853.3 | 1584 | 1715 | 1818 | 1823 | 0 | 12.04 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 323 | 543.2 | 870 | 1097 | 1205 | 1226 | 0 | 14.88 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 984 | 984 | 984 | 984 | 984 | 0 | 1.02 |
| CP-AUTH-01 POST /api/auth/login | login | 787 | 689 | 906 | 927 | 973 | 1009 | 0 | 6.51 |
| CP-CLI-01 GET /api/clientes | lectura | 1283 | 695.9 | 901 | 920 | 978 | 1056 | 0 | 10.63 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 1242 | 707.7 | 901 | 920 | 970 | 1073 | 0 | 10.29 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 1225 | 708 | 897 | 916 | 981 | 1022 | 0 | 10.14 |
| CP-PAG-08 GET /api/pagos | lectura | 1266 | 696.3 | 892 | 914 | 964 | 1023 | 0 | 10.49 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 1258 | 698.8 | 896 | 914 | 948 | 1016 | 0 | 10.43 |
| CP-MEM-01 POST /api/membresias | escritura | 1156 | 693.6 | 892 | 913 | 953 | 1008 | 0 | 9.58 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 1234 | 705.2 | 892 | 912 | 957 | 1075 | 0 | 10.21 |
| CP-ACC-12 GET /api/accesos | lectura | 1250 | 700.1 | 893 | 911 | 960 | 1023 | 0 | 10.36 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 1150 | 690.8 | 889 | 911 | 949 | 1024 | 0 | 9.52 |
| CP-SYS-02 GET /health/db | lectura | 1218 | 707.1 | 891 | 910 | 963 | 1022 | 0 | 10.09 |
| CP-MEM-08 GET /api/membresias | lectura | 1276 | 690.9 | 888 | 906 | 949 | 999 | 0 | 10.57 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 227 | 111.9 | 670 | 810 | 885 | 932 | 0 | 1.9 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 892 | 530.4 | 786 | 804 | 839 | 936 | 0 | 7.61 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 227 | 102.1 | 621 | 788 | 910 | 977 | 0 | 1.91 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 280 | 283.8 | 460 | 544 | 604 | 635 | 0 | 13.04 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 460 | 460 | 460 | 460 | 460 | 0 | 2.17 |
| CP-SYS-01 GET /health | lectura | 1218 | 23.1 | 87 | 102 | 187 | 211 | 0 | 10.16 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 226 | 6.6 | 9 | 17 | 126 | 166 | 0 | 1.9 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 15 | 15 | 15 | 15 | 15 | 0 | 66.67 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 227 | 5 | 8 | 14 | 112 | 226 | 0 | 1.9 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 227 | 4.4 | 8 | 13 | 108 | 117 | 0 | 1.9 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 227 | 4.6 | 7 | 12 | 100 | 161 | 0 | 1.9 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 10 | 10 | 10 | 10 | 10 | 0 | 100 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 8 | 8 | 8 | 8 | 8 | 0 | 125 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 7 | 7 | 7 | 7 | 7 | 0 | 142.86 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 2 | 2 | 2 | 2 | 2 | 0 | 500 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 7522 |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 569 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 43 |
