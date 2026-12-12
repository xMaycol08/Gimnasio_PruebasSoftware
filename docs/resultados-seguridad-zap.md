# Resultados de seguridad con OWASP ZAP (fase 6)

Escaneos reales con **OWASP ZAP 2.17.0** (Automation Framework, por línea de comandos, JVM con `-Xmx1g`, proxy en `127.0.0.1:8090`) contra el back local (`http://localhost:3000`, `NODE_ENV=production`, `RATE_LIMIT_ENABLED=false`), el 2026-12-12. Cómo repetirlos: [guía de réplica, fase 6](guia-replica.md#fase-6-estrés-con-jmeter-y-seguridad-con-owasp-zap).

| Plan | Qué hace |
|---|---|
| [`pruebas/zap/gimnasio-zap.yaml`](../pruebas/zap/gimnasio-zap.yaml) | Comprueba que va autenticado (`GET /api/clientes` → 200), importa [`openapi.json`](../pruebas/zap/openapi.json) (25 operaciones, una petición por operación con los ejemplos), spider, escaneo pasivo, **escaneo activo** (política por defecto, fuerza y umbral *medium*) y reportes HTML, JSON y Markdown |
| [`pruebas/zap/gimnasio-zap-sin-token.yaml`](../pruebas/zap/gimnasio-zap-sin-token.yaml) | Las 25 operaciones **sin** token: 23 deben responder 401 y `/health` y `/health/db` 200 |

**Autenticación**: el JWT sale de un login real hecho por [`ejecutar-zap.ps1`](../pruebas/zap/scripts/ejecutar-zap.ps1). ZAP lo recibe por sus variables de entorno nativas (`ZAP_AUTH_HEADER_VALUE=Bearer ***`, `ZAP_AUTH_HEADER=Authorization`, `ZAP_AUTH_HEADER_SITE=localhost`) y lo agrega a cada petición. No está en ningún archivo: el script busca el token y la contraseña en los reportes y en el home temporal de ZAP antes de borrarlo, y no encontró nada en ninguna de las dos fases.

> **Lección aprendida**: la primera versión del plan ponía `Bearer ${ZAP_TOKEN}` en una regla del *Replacer*. ZAP 2.17 **no expande** variables de entorno en reglas del Replacer ni en cabeceras del *requestor*. Un servidor de eco local mostró que enviaba el texto literal `${ZAP_TOKEN}`, o ninguna cabecera, y el back respondía 401 a todo. Ese primer "antes" era un escaneo **sin autenticar** y se descartó. Por eso el plan ahora empieza con un job que exige `200` en `GET /api/clientes`: si la autenticación falla, el plan termina con aviso en vez de producir un reporte engañoso.

Los reportes crudos (`pruebas/zap/reportes/zap-antes.*`, `zap-despues.*`, `zap-sin-token-*.md`) quedan fuera de git. Este documento resume lo que contienen.

## 1. Antes y después

| Alerta (ZAP) | Riesgo (confianza) | CWE | Endpoint y evidencia | Antes | Después | Veredicto |
|---|---|---|---|---|---|---|
| Path Traversal (regla 6) | Alto (**baja**) | 22 | `POST /api/membresias`, parámetro `nombre`, ataque `membresias` | 1 | 1 | **Falso positivo** (§2.1) |
| Timestamp Disclosure - Unix (10096) | Bajo (baja) | 497 | `GET/POST /api/clientes`, evidencia `1710034065` | 1 | 2 | **Falso positivo**: es la cédula de ejemplo, no una marca de tiempo |
| Authentication Request Identified (10111) | Informativa | — | `POST /api/auth/login` (campo `password`) | 1 | 1 | Informativa: ZAP reconoce el login, no es una debilidad |
| User Agent Fuzzer (10104) | Informativa | — | `GET /api/membresias`, `POST /api/clientes` | 3 | 3 | Informativa: la respuesta es la misma con cualquier `User-Agent` (lo correcto) |
| **Error 500 con texto que contiene `\u0000`** (detectado en el log del back durante el activo) | — (ZAP no lo alerta porque el mensaje es genérico) | 20 / 209 | `POST /api/membresias` y demás escrituras con texto: PostgreSQL `22021 invalid byte sequence for encoding "UTF8": 0x00` | **1 × 500** | **0** | **Real, corregido** (§2.2) |
| Plan sin token: 25 operaciones | — | 306 | 23 → 401, `/health*` → 200 | 0 desvíos | 0 desvíos | Cumple |

No hubo alertas **altas o medias reales** ni en el antes ni en el después. Insights del reporte: 100 % de las respuestas son `application/json`. Las respuestas fueron 52 % 2xx y 47 % 4xx en el antes, y 43 % 2xx y 56 % 4xx en el después. El back respondió 400 a lo que antes era 500 y el escaneo activo no dejó **ningún error** en el log del back.

## 2. Análisis de cada hallazgo

### 2.1 Path Traversal en `POST /api/membresias` (falso positivo)

La regla 6 cambia el valor de `nombre` por el último segmento de la ruta (`membresias`) y luego por un nombre que no existe. Si las dos respuestas difieren, deduce que el parámetro "abre un archivo". Aquí difieren por otra razón: cada `POST` crea una membresía con un `id` nuevo, o responde 409 si el nombre ya existe. ZAP mismo lo marca con confianza **baja**. Comprobaciones:

- El back no usa `nombre` (ni ningún dato de entrada) para leer archivos. El único uso de `fs`/`path` está en [`src/cargarModulos.js`](../src/cargarModulos.js), que al arrancar lista la carpeta fija `src/modules`.
- `nombre` se guarda con una consulta parametrizada (`$1`) en `membresia.nombre` (`VARCHAR(30)`, único y con `CHECK` de no vacío).
- Las rutas con `..` (`/health/../api/clientes`) responden 404 y no salen de la API.

Se deja visible en el reporte (no se oculta con un filtro de alertas) y se documenta aquí.

### 2.2 Texto con el carácter NUL → 500 (real, corregido con TDD)

- **Evidencia**: durante el escaneo activo, un valor con `\u0000` llegó a PostgreSQL, que lo rechazó con el código `22021`. El manejador de errores no lo conocía y respondió `500 {"error":"Error interno del servidor"}`. Se reprodujo a mano: `POST /api/membresias` con `{"nombre":"zap\u0000nul",...}` → **500**.
- **Relación con P2**: es el mismo tipo de hallazgo que *"Divulgación de error de aplicación"* del reporte de clase (un 500 provocado por la entrada del usuario). Aquí el mensaje ya no filtraba detalles (fase 2), pero el código 500 era incorrecto, porque el error es del cliente.
- **Corrección (TDD)**: primero, en [`tests/seguridad/limites.test.js`](../tests/seguridad/limites.test.js), el caso `22021` en la tabla de errores que deben dar 400 y una prueba de que el mensaje no expone el error de PostgreSQL (CP-SEG-ZAP-01). Las dos estaban en rojo. Después, `22021: 'Un texto contiene caracteres no permitidos'` en [`src/shared/manejadorErrores.js`](../src/shared/manejadorErrores.js), y pasaron a verde.
- **Después**: la misma petición responde `400 {"error":"Un texto contiene caracteres no permitidos"}`; en el escaneo "después" el log del back quedó sin errores.

### 2.3 Falsos positivos e informativas

- **Timestamp Disclosure**: `1710034065` es la cédula de ejemplo de `openapi.json`. Como número de 10 dígitos, ZAP lo interpreta como fecha Unix (2024-03-09). No es información del servidor.
- **Authentication Request Identified** y **User Agent Fuzzer** son informativas: sirven para configurar la autenticación en ZAP y para ver si el servidor cambia con el navegador. Ninguna requiere cambios.

## 3. Hallazgos del reporte de clase (P2) comparados con este back

| Alerta en `zap_report_backend_reservas.html` (P2) | Riesgo | Estado en este back | Cómo se comprobó |
|---|---|---|---|
| CSP: Failure to Define Directive with No Fallback | Medio | **No aparece** | `helmet` con `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` (fase 2) |
| Configuración incorrecta Cross-Domain (CORS `*`) | Medio | **No aparece** | CORS solo para `CORS_ORIGIN` y rechaza `*`. Con `Origin: https://atacante.ejemplo.com` no se devuelve `Access-Control-Allow-Origin`, ni en GET ni en *preflight* |
| Divulgación de error de aplicación (500) | Bajo | **Corregido** | Fase 2: mensajes genéricos y errores de PostgreSQL 23514/22001/22003/22P02 → 400. Fase 6: también 22021 (§2.2) |
| `X-Powered-By` | Bajo | **No aparece** | `helmet` lo quita (`curl -I /health` sin `X-Powered-By`) |
| Falta `X-Content-Type-Options` | Bajo | **No aparece** | `X-Content-Type-Options: nosniff` en todas las respuestas |

Cabeceras de seguridad verificadas en `GET /health`: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy: same-origin`, `X-Permitted-Cross-Domain-Policies: none`.

## 4. Riesgos aceptados y límites del escaneo

| Tema | Decisión |
|---|---|
| Rate limit apagado durante el escaneo | Necesario para que ZAP no reciba solo 429. El límite se prueba aparte (CP-AUTH-09 en Jest) y en producción va activo |
| HTTP sin TLS en local | El back local corre en HTTP; en producción el TLS lo pone la plataforma (HSTS ya se envía) |
| Duración del activo acotada (1 min por regla, 7 min en total) | Cuida la memoria del equipo. Con 25 operaciones terminó en ~1 min, antes del tope |
| Escaneo de la API, no del front | El front Angular se cubre con E2E (fase 5); su CSP y cabeceras dependen del hosting |
| Datos creados por el activo (~82 membresías y 1 cliente) | `restaurar-base.js` toma una foto antes y deja la base idéntica al final (verificado en las dos fases) |

## 5. Verificación

- Back después de los cambios: Jest **465/465** en 55 suites, cobertura 97,53 % de *statements*, 95,95 % de *branches*, 96,8 % de *functions* y 97,47 % de *lines*; lint con 0 problemas.
- Front sin cambios: Vitest 444/444 con 100 % de cobertura; `ng lint` sin problemas.
- E2E: Playwright **102/102** en Chromium y Firefox.
- Secretos: ni el token ni la contraseña aparecen en los reportes, en el home temporal de ZAP (borrado al terminar) ni en los archivos nuevos del repo.
- Base al final: `cliente 0, membresia 1, pago 0, acceso 0, usuario 1`, igual que al inicio.
