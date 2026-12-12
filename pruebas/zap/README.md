# Pruebas de seguridad con OWASP ZAP 2.17.0 (fase 6)

Paso a paso (GUI, CLI y exposición): [`docs/guia-replica.md`](../../docs/guia-replica.md#fase-6-estrés-con-jmeter-y-seguridad-con-owasp-zap). Hallazgos y antes/después: [`docs/resultados-seguridad-zap.md`](../../docs/resultados-seguridad-zap.md).

| Ruta | Qué es | ¿Git? |
|---|---|---|
| `openapi.json` | OpenAPI 3.0.3 de los 25 endpoints reales (esquemas, errores y `bearerAuth`) | Sí |
| `gimnasio-zap.yaml` | Plan del Automation Framework: Replacer (Bearer), importación OpenAPI, spider, pasivo, **activo** y reportes HTML/JSON/MD | Sí |
| `gimnasio-zap-sin-token.yaml` | Cada operación **sin** token debe dar 401 (`/health*` 200) + pasivo | Sí |
| `scripts/ejecutar-zap.ps1` | Login real → `ZAP_AUTH_HEADER_VALUE` → ZAP por CLI (`-Xmx1g`, puerto 8090, home temporal) → restaura la base → busca secretos en los reportes | Sí |
| `scripts/restaurar-base.js` | Foto y restauración de `membresia`, `cliente`, `pago` y `acceso` | Sí |
| `reportes/`, `sesion/` | Reportes crudos y foto de la base | **No** (`.gitignore`) |

```powershell
# Back con PostgreSQL de Docker y rate limit apagado (para que ZAP llegue a la lógica)
$env:RATE_LIMIT_ENABLED='false'; npm start                       # terminal 1
.\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase antes                # terminal 2
# ...corregir con TDD...
.\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase despues
start pruebas\zap\reportes\zap-despues.html
```

El token nunca se escribe: entra por las variables de entorno nativas de ZAP `ZAP_AUTH_HEADER=Authorization`, `ZAP_AUTH_HEADER_SITE=localhost` y `ZAP_AUTH_HEADER_VALUE=Bearer <JWT>` (solo del proceso). ZAP 2.17 no expande `${VAR}` en reglas del Replacer ni en cabeceras del requestor (envía el texto literal y el back responde 401), por eso no se usa el Replacer. El primer job del plan comprueba que `GET /api/clientes` responde 200.
