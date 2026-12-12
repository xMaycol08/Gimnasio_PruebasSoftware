# Resumen JMeter: estrés por escalones con el pool de pg = 10 (antes)

| Escalón | Hilos (máx.) | Muestras | req/s | Media | p90 | p95 | p99 | Máx. | Error % | 5xx | Lentas | ¿Quiebre? |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| estres-100 | 106 | 16940 | 133.79 | 663.4 | 1627 | 1888 | 2067 | 2434 | 1.86 | 0 | 315 | No |
| estres-200 | 206 | 24297 | 191.97 | 897.7 | 2151 | 2517 | 2733 | 2983 | 12.78 | 0 | 3113 | **Sí** |
| estres-300 | 306 | 28629 | 225.99 | 1132.7 | 2428 | 2587 | 2761 | 3547 | 28.41 | 0 | 8154 | **Sí** |

Punto de quiebre (primer escalón con error > 5 % o p95 > 2000 ms): **estres-200**.
