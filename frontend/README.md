# Front-end: Gimnasio (Angular 22 + Vitest)

Panel de administración conectado a la API del repositorio (`../src`), hecho con TDD (patrón
Arrange-Act-Assert). Fase 3: login JWT, layout, clientes y membresías. Fase 4: pagos (registro,
renovación y anulación), accesos (entrada, salida, quién está dentro e historial) y reportes
(vencimientos, morosos y asistencia).

```powershell
npm ci                # dependencias
npm start             # http://localhost:4200 (la API debe estar en http://localhost:3000)
npm test              # Vitest en modo watch
npm run test:cov      # una corrida con cobertura (falla si alguna métrica baja de 90 %)
npm run lint          # ng lint (angular-eslint)
npm run build         # compilación de producción en dist/frontend
```

Paso a paso completo, requisitos y qué mostrar en la exposición: [`../docs/guia-replica.md`](../docs/guia-replica.md) (fases 3 y 4).
Convenciones de pruebas: [`../docs/estrategia-tdd-front.md`](../docs/estrategia-tdd-front.md).
