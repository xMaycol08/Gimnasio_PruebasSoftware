# Resumen JMeter: estres-200 (pool de pg = 10)

Generado por `scripts/resumir-resultados.js` el 2026-12-12T21:18:35.044Z a partir de `resultados/estres-200.jtl`.
Entorno: Windows_NT 10.0.26300, AMD Ryzen 5 7535HS with Radeon Graphics (12 hilos lógicos), 15.3 GB de RAM, Node v24.22.2, Java 21.0.9. Back y JMeter en la misma máquina; PostgreSQL 16 en Docker.

## Global

| Hilos (máx.) | Duración | Muestras | Throughput | Media | Mediana | p90 | p95 | p99 | Máx. | Error % | 5xx | Sin respuesta | Lentas (> umbral) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 206 | 126.6 s | 24297 | 191.97 req/s | 897.7 ms | 656 ms | 2151 ms | 2517 ms | 2733 ms | 2983 ms | 12.78 % | 0 | 0 | 3113 |

## Veredicto: NO APROBADO

| Criterio | Valor | Resultado |
| --- | --- | --- |
| Error <= 5 % (si no, escalón de quiebre) | 12.78 % | **No cumple** |
| p95 global <= 2000 ms (si no, escalón de quiebre) | 2517 ms | **No cumple** |
| Sin respuestas 500 | 0 respuestas 5xx | Cumple |

## Por petición (ordenado por p95, tiempos en ms)

| Petición | Tipo | Muestras | Media | p90 | p95 | p99 | Máx. | Error % | req/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CP-PAG-01 POST /api/pagos | escritura | 2653 | 2329.8 | 2724 | 2771 | 2844 | 2983 | 86.92 | 21.96 |
| CP-ACC-01 POST /api/accesos/entrada | escritura | 312 | 1166.8 | 2087 | 2219 | 2316 | 2413 | 11.54 | 10.83 |
| CP-CLI-05 POST /api/clientes | escritura | 3443 | 1790 | 2080 | 2117 | 2211 | 2314 | 22.16 | 28.5 |
| CP-ACC-08 POST /api/accesos/entrada doble → 409 | control | 235 | 280.7 | 1714 | 1899 | 2081 | 2100 | 0 | 1.97 |
| CP-ACC-02 POST /api/accesos/salida | escritura | 276 | 871.3 | 1503 | 1627 | 1755 | 1778 | 0 | 10.01 |
| CP-PAG-10 GET /api/pagos/vigencia/{id} | lectura | 312 | 561.9 | 924 | 1008 | 1163 | 1221 | 0 | 11.74 |
| [setUp] CP-AUTH-01 POST /api/auth/login | control | 1 | 961 | 961 | 961 | 961 | 961 | 0 | 1.04 |
| CP-AUTH-01 POST /api/auth/login | login | 931 | 581.6 | 728 | 763 | 814 | 872 | 0 | 7.72 |
| CP-REP-03 GET /api/reportes/vencimientos/morosos | lectura | 987 | 591.4 | 726 | 758 | 824 | 854 | 0 | 8.19 |
| CP-REP-01 GET /api/reportes/vencimientos/por-vencer | lectura | 990 | 592.1 | 731 | 757 | 808 | 856 | 0 | 8.22 |
| CP-CLI-02 GET /api/clientes/{id} | lectura | 2653 | 603.6 | 716 | 753 | 794 | 855 | 0 | 22.12 |
| CP-PAG-08 GET /api/pagos | lectura | 1006 | 583.2 | 721 | 752 | 811 | 917 | 0 | 8.35 |
| CP-MEM-01 POST /api/membresias | escritura | 926 | 576.9 | 721 | 752 | 804 | 865 | 0 | 7.7 |
| CP-CLI-01 GET /api/clientes | lectura | 1017 | 581.1 | 720 | 750 | 817 | 861 | 0 | 8.45 |
| CP-ACC-11 GET /api/accesos/dentro | lectura | 1002 | 582.6 | 720 | 750 | 807 | 849 | 0 | 8.31 |
| CP-MEM-09 GET /api/membresias/{id} | lectura | 923 | 575.9 | 715 | 750 | 798 | 845 | 0 | 7.66 |
| CP-ACC-12 GET /api/accesos | lectura | 996 | 581.9 | 713 | 747 | 798 | 854 | 0 | 8.27 |
| CP-MEM-08 GET /api/membresias | lectura | 1013 | 578.3 | 713 | 746 | 805 | 852 | 0 | 8.41 |
| CP-REP-05 GET /api/reportes/asistencia | lectura | 981 | 591.3 | 715 | 746 | 814 | 845 | 0 | 8.14 |
| CP-SYS-02 GET /health/db | lectura | 972 | 587.4 | 714 | 740 | 798 | 841 | 0 | 8.1 |
| CP-SYS-10 GET /api/clientes/99999999999 → 400 | control | 235 | 95.1 | 591 | 663 | 709 | 789 | 0 | 1.97 |
| CP-CLI-14 POST /api/clientes cédula duplicada → 409 | control | 236 | 105.7 | 597 | 651 | 738 | 811 | 0 | 1.97 |
| CP-PAG-08 GET /api/pagos?id_cliente={id} | lectura | 276 | 298.7 | 476 | 548 | 629 | 635 | 0 | 10.62 |
| [prep] POST /api/accesos/entrada del cliente fijo | control | 1 | 420 | 420 | 420 | 420 | 420 | 0 | 2.38 |
| CP-SYS-01 GET /health | lectura | 972 | 28 | 96 | 106 | 181 | 214 | 0 | 8.14 |
| CP-CLI-06 POST /api/clientes cédula inválida → 400 | control | 236 | 6.5 | 9 | 88 | 102 | 117 | 0 | 1.97 |
| CP-SYS-04 GET /api/no-existe → 404 | control | 235 | 7 | 9 | 23 | 107 | 189 | 0 | 1.98 |
| CP-AUTH-05 GET /api/clientes sin token → 401 | control | 236 | 5.6 | 9 | 17 | 112 | 173 | 0 | 1.97 |
| CP-AUTH-06 GET /api/clientes con token inválido → 401 | control | 236 | 5.7 | 9 | 16 | 97 | 205 | 0 | 1.97 |
| [setUp] CP-CLI-05 POST /api/clientes (cliente fijo) | control | 1 | 9 | 9 | 9 | 9 | 9 | 0 | 111.11 |
| [setUp] CP-PAG-01 POST /api/pagos | control | 1 | 9 | 9 | 9 | 9 | 9 | 0 | 111.11 |
| [setUp] CP-MEM-01 POST /api/membresias (membresía base) | control | 1 | 8 | 8 | 8 | 8 | 8 | 0 | 125 |
| [tearDown] CP-ACC-13 GET /api/accesos?id_cliente= (una sola entrada abierta) | control | 1 | 4 | 4 | 4 | 4 | 4 | 0 | 250 |
| [tearDown] CP-SYS-02 GET /health/db | control | 1 | 2 | 2 | 2 | 2 | 2 | 0 | 500 |

## Fallos más frecuentes

| Petición y motivo | Cantidad |
| --- | --- |
| CP-PAG-01 POST /api/pagos — Lenta (> umbral) con HTTP 201 | 2306 |
| CP-CLI-05 POST /api/clientes — Lenta (> umbral) con HTTP 201 | 763 |
| CP-ACC-01 POST /api/accesos/entrada — Lenta (> umbral) con HTTP 201 | 36 |
