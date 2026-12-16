# Gimnasio_PruebasSoftware

Sistema de Gestión de Gimnasio / Control de Membresías.

Proyecto de la asignatura **Pruebas de Software** (NRC 36843, Carrera de Software, Universidad de las Fuerzas Armadas ESPE, periodo septiembre 2026 – febrero 2027). Docente: Ing. Luis Castillo, Mgtr.

**Alcance (segundo parcial):** API REST con autenticación JWT y un front-end Angular conectado a ella. Se prueba en todos los niveles: unitarias e integración (Jest y Vitest, cobertura ≥ 90 %), E2E (Playwright en Chromium y Firefox), estrés (JMeter), seguridad (OWASP ZAP), análisis estático (SonarQube) e integración continua (GitHub Actions). El informe completo está en [`docs/informe-parcial-2.md`](docs/informe-parcial-2.md).

## Equipo

| Integrante | Responsabilidad principal |
|---|---|
| Maycol Celi | Pagos (`PAGO`) y configuración de calidad (Jest, ESLint, SonarQube, CI) |
| Rubén Bustos | Clientes (`CLIENTE`) |
| Andres Espinosa | Membresías (`MEMBRESIA`) |
| Danny Tiupul | Accesos (`ACCESO`) |

El detalle del reparto está en [`docs/planificacion/asignacion-y-arquitectura.md`](docs/planificacion/asignacion-y-arquitectura.md).

## Descripción

El gimnasio vende **membresías** (semanal, mensual, anual) a sus **clientes**. Cada compra se registra como un **pago** que fija la fecha de vencimiento, y cada entrada o salida queda registrada como un **acceso**. Solo los clientes con membresía vigente pueden ingresar.

El sistema se escogió porque tiene fechas, pagos y estados (activo/vencido), lo que permite diseñar muchas pruebas: valores límite, particiones de equivalencia, tablas de decisión y transiciones de estado.

## Arquitectura

```
Navegador → Front Angular 22 (localhost:4200) ── JWT ──→ API Express (localhost:3000) → PostgreSQL 16
                                                         auth, cliente, membresia,       (Docker en local)
                                                         pago, acceso, reporte
```

Cada módulo del back tiene router, servicio, validaciones y repositorio (SQL parametrizado). Un manejador central traduce los errores de PostgreSQL a 400, 404 o 409.

## Tecnologías

| Uso | Herramienta y versión |
|---|---|
| API | Node.js 24 (mínimo 20) con Express 4.22 |
| Front-end | Angular 22.3 (TypeScript 6.0) |
| Base de datos | PostgreSQL 16 (Docker en local y en el CI) |
| Pruebas del back | Jest 30 + Supertest 7 + pg-mem 3 |
| Pruebas del front | Vitest 5 |
| E2E | Playwright 1.66 (Chromium y Firefox) |
| Estrés | Apache JMeter 5.6.3 |
| Seguridad | OWASP ZAP 2.17.0 |
| Calidad | ESLint, `ng lint` y SonarQube Community 26.9 |
| CI | GitHub Actions (jobs `back`, `front` y `e2e`) |
| Endpoints a mano | Postman y newman |

## Levantar todo en local

Requisitos: Node.js 24, Docker Desktop y Git. Los comandos son de PowerShell, desde la raíz del repositorio. El paso a paso completo está en [`docs/guia-replica.md`](docs/guia-replica.md).

```powershell
git clone https://github.com/xMaycol08/Gimnasio_PruebasSoftware.git
cd Gimnasio_PruebasSoftware
npm install
cd frontend; npm install; cd ..
copy .env.example .env               # completa los valores (***) por un medio privado
docker compose up -d postgres        # PostgreSQL 16 en el puerto 5433, carga el esquema y las migraciones
npm run seed:admin                   # crea el administrador con ADMIN_EMAIL y ADMIN_PASSWORD del .env
npm run dev                          # API en http://localhost:3000 (prueba: /health/db)
```

En otra terminal:

```powershell
cd frontend
npm start                            # front en http://localhost:4200
```

El `.env` con valores reales **no se sube a Git**. Sin Docker, `npm run start:memoria` levanta la API sobre pg-mem.

## Cómo correr cada tipo de prueba

| Prueba | Comando |
|---|---|
| Lint del back | `npm run lint` |
| Jest con cobertura (back, umbral 90 %) | `npm run test:cov` → `coverage/lcov-report/index.html` |
| Vitest con cobertura (front, umbral 90 %) y lint | `cd frontend; npm run test:cov; npm run lint` → `frontend/coverage/frontend/index.html` |
| Playwright (Chromium y Firefox; levanta API y front solo) | `npm run e2e`; reporte con `npm run e2e:reporte`; modo interactivo con `npm run e2e:ui` |
| Postman con newman | `npm run test:postman` (con `npm run start:memoria` en otra terminal) |
| JMeter (carga, estrés y pico) | `.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil carga` |
| OWASP ZAP | `.\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase despues` |
| SonarQube | `sonar-scanner "-Dsonar.host.url=http://localhost:9000"` con `$env:SONAR_TOKEN` definido |

JMeter y ZAP se ejecutan contra el back local con el rate limit apagado; los requisitos y pasos están en la guía de réplica, fase 6.

## Resultados (12 de diciembre de 2026)

| Herramienta | Resultado |
|---|---|
| Jest (back) | 537 pruebas; cobertura 98,09 % sentencias, 96,68 % ramas, 97,90 % funciones, 98,04 % líneas |
| Vitest (front) | 455 pruebas; 100 % en las cuatro métricas |
| Playwright | 102/102 (50 por navegador + preparación y limpieza), 0 flaky |
| JMeter | Carga aprobada (85,07 req/s, p95 311 ms, 0 % de error); punto de quiebre en 200 hilos; pico no aprobado (91,87 % de error en la ráfaga) |
| OWASP ZAP | Sin alertas reales altas ni medias; un 500 real corregido; rutas protegidas → 401 sin token |
| SonarQube | Quality Gate OK, 0 issues, cobertura 98,7 %, duplicación 0,5 % |
| GitHub Actions | Corrida #39 en verde (back, front y e2e) |

## Base de datos

**Motor: PostgreSQL.** El modelo es relacional (claves foráneas, restricciones `CHECK` y `UNIQUE`) y las restricciones del esquema sirven para probar errores de integridad.

- Esquema: [`database/schema.sql`](database/schema.sql); migraciones en [`database/migraciones/`](database/migraciones/) (integridad y tabla `usuario`). Docker las carga solas la primera vez.
- [`database/seguridad-rls.sql`](database/seguridad-rls.sql) activa RLS; se usó con la base en Supabase del primer parcial.
- Diagramas en [`docs/modelado/`](docs/modelado/).
- Jest no necesita base de datos: usa stubs y pg-mem.

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/informe-parcial-2.md`](docs/informe-parcial-2.md) | Informe del segundo parcial (pruebas, cobertura, JMeter, ZAP, SonarQube y CI) |
| [`docs/guia-exposicion.md`](docs/guia-exposicion.md) | Guion de la exposición del segundo parcial |
| [`docs/exposicion/presentacion.html`](docs/exposicion/presentacion.html) | Diapositivas de la exposición (también en [PDF](docs/exposicion/presentacion.pdf)) |
| [`docs/guia-replica.md`](docs/guia-replica.md) | Paso a paso para repetir todo en otro equipo |
| [`docs/plan-pruebas-parcial-2.md`](docs/plan-pruebas-parcial-2.md) | Plan de pruebas: endpoints, casos, criterios y excepciones |
| [`docs/matriz-trazabilidad.md`](docs/matriz-trazabilidad.md) | Requisito → caso → herramienta → archivo → estado |
| [`docs/estrategia-tdd-front.md`](docs/estrategia-tdd-front.md) | TDD y patrón AAA en el front |
| [`docs/resultados-estres-jmeter.md`](docs/resultados-estres-jmeter.md) | Resultados de JMeter |
| [`docs/resultados-seguridad-zap.md`](docs/resultados-seguridad-zap.md) | Resultados de OWASP ZAP |
| [`docs/correccion-parcial-1.md`](docs/correccion-parcial-1.md) | Corrección de los defectos del primer parcial |
| [`docs/modelado/`](docs/modelado/) | Modelos conceptual, lógico y físico (`.mmd`, Mermaid) |
| [`docs/planificacion/reparto-trabajo.mmd`](docs/planificacion/reparto-trabajo.mmd) | Reparto por fases y flujo de Pull Requests |
| [`docs/planificacion/asignacion-y-arquitectura.md`](docs/planificacion/asignacion-y-arquitectura.md) | Funcionamiento, arquitectura, contratos y reglas anti-conflicto |
| [`docs/guias/`](docs/guias/) | Inicio rápido, plantilla de módulo, Postman y SonarQube (primer parcial) |
| [`docs/tareas/`](docs/tareas/) | Guía por integrante y defectos del primer parcial |
| [`docs/tareas/fase-2.md`](docs/tareas/fase-2.md) | Integración entre módulos, reportes y uso de la base de datos |

## Flujo de trabajo

1. Por acuerdo del grupo, nadie hace push directo a `main` (GitHub no lo bloquea, así que depende de todos): todo entra por Pull Request.
2. Cada funcionalidad se desarrolla en su propia rama creada desde `main` (por ejemplo `feature/clientes` o `feat/parcial-2`).
3. Quien termina abre un Pull Request hacia `main`. Lo revisa el compañero asignado y debe tener el CI en verde (back, front y e2e).
4. **Maycol hace el merge de todos los PRs** con **Squash and merge**. Así el historial de `main` queda limpio y uniforme, y el mensaje del commit lo controla una sola persona.

## Estado

- Primer parcial: hecho, con los defectos intencionales corregidos ([`docs/correccion-parcial-1.md`](docs/correccion-parcial-1.md)).
- Segundo parcial: fases F0 a F7 hechas; informe en [`docs/informe-parcial-2.md`](docs/informe-parcial-2.md).
