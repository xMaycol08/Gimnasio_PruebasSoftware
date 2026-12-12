# Resumen JMeter: estrés por escalones con el pool de pg = 30 (después, DB_POOL_MAX=30)

| Escalón | Hilos (máx.) | Muestras | req/s | Media | p90 | p95 | p99 | Máx. | Error % | 5xx | Lentas | ¿Quiebre? |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| estres-100 | 106 | 18281 | 144.46 | 614.9 | 1410 | 1613 | 1797 | 3323 | 0.25 | 0 | 45 | No |
| estres-200 | 206 | 25936 | 204.71 | 841 | 1970 | 2245 | 2642 | 3149 | 9.34 | 0 | 2425 | **Sí** |
| estres-300 | 306 | 29581 | 233.4 | 1096.4 | 2325 | 2447 | 2876 | 3303 | 26.06 | 0 | 7727 | **Sí** |

Punto de quiebre (primer escalón con error > 5 % o p95 > 2000 ms): **estres-200**.
