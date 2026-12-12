# Pruebas de rendimiento con JMeter 5.6.3 (fase 6)

Paso a paso completo (GUI, CLI y exposición): [`docs/guia-replica.md`](../../docs/guia-replica.md#fase-6-estrés-con-jmeter-y-seguridad-con-owasp-zap). Resultados y análisis: [`docs/resultados-estres-jmeter.md`](../../docs/resultados-estres-jmeter.md).

| Ruta | Qué es | ¿Git? |
|---|---|---|
| `gimnasio.jmx` | Plan: setUp (login + datos base), 7 grupos de hilos, tearDown, aserciones y listeners | Sí |
| `perfiles/carga.properties`, `estres.properties`, `pico.properties` | Hilos, rampa, duración y pausas de cada perfil (`-q`) | Sí |
| `datos/clientes.csv` | 40 000 clientes: nombre del equipo + cédula válida y única | Sí |
| `scripts/generar-datos.js` | Genera el CSV (`--cantidad N`) | Sí |
| `scripts/ejecutar-perfil.ps1` | Corre un perfil por CLI: `.jtl`, reporte HTML, resumen y limpieza | Sí |
| `scripts/resumir-resultados.js` | Resumen en Markdown/JSON con el veredicto contra los umbrales | Sí |
| `scripts/limpiar-datos.js` | Borra lo que creó JMeter (correos `jm.*@ejemplo.com`, membresías `jm *`) | Sí |
| `resumenes/*.md`, `*.json` | Resultados resumidos de cada corrida | Sí |
| `resultados/*.jtl`, `*.log`, `reportes/<perfil>/` | Resultados crudos y reporte HTML | **No** (`.gitignore`) |

## Uso rápido (PowerShell, desde la raíz)

```powershell
# 1. Base y back (rate limit apagado SOLO para JMeter)
docker compose up -d postgres
$env:RATE_LIMIT_ENABLED='false'; $env:NODE_ENV='production'; npm start      # terminal 1

# 2. Perfiles (terminal 2). JMeter: define JMETER_HOME o deja apache-jmeter-5.6.3 junto al repo
$env:JMETER_HOME = 'C:\ruta\apache-jmeter-5.6.3'
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil carga
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil estres -Escalones 100,200,300
.\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil pico
node pruebas\jmeter\scripts\resumir-resultados.js --consolidar-estres

# 3. Reporte HTML
start pruebas\jmeter\reportes\carga\index.html
```

Credenciales: el plan lee `ADMIN_EMAIL` y `ADMIN_PASSWORD` del **entorno** (`System.getenv` en el login). El script las carga del `.env` solo para su proceso; no se pasan con `-J` porque JMeter escribe las propiedades `-J` en `jmeter.log`. Para la GUI, define las dos variables en la misma terminal antes de abrir `jmeter.bat`.
