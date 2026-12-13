<#
.SYNOPSIS
  Ejecuta un perfil de JMeter (carga, estres o pico) por CLI contra el back local y genera el
  .jtl, el reporte HTML (-e -o), el resumen en Markdown y limpia los datos creados.

.EXAMPLE
  # Desde la raíz del repo, con el back en http://localhost:3000 y RATE_LIMIT_ENABLED=false
  .\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil carga
  .\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil estres -Escalones 100,200,300
  .\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil pico
  .\pruebas\jmeter\scripts\ejecutar-perfil.ps1 -Perfil carga -Extra '-Jduracion=20','-JhilosFlujo=2'   # humo

.NOTES
  Credenciales: ADMIN_EMAIL y ADMIN_PASSWORD se toman del entorno o, si no están, del .env de la
  raíz. Solo se cargan en el entorno de ESTE proceso (JMeter las lee con System.getenv); no se
  imprimen ni se pasan con -J (JMeter escribe las propiedades -J en jmeter.log).
#>
param(
  [Parameter(Mandatory = $true)][ValidateSet('carga', 'estres', 'pico')][string]$Perfil,
  [int[]]$Escalones = @(100, 200, 300),
  [string]$JMeter = $(if ($env:JMETER_HOME) { Join-Path $env:JMETER_HOME 'bin\jmeter.bat' } else { '' }),
  [string]$UrlBack = 'http://localhost:3000',
  [string[]]$Extra = @(),
  [switch]$SinLimpiar
)

$ErrorActionPreference = 'Stop'
$raiz = Resolve-Path (Join-Path $PSScriptRoot '..\..\..')
$dirJm = Join-Path $raiz 'pruebas\jmeter'

if (-not $JMeter) {
  $candidato = Join-Path $raiz '..\apache-jmeter-5.6.3\bin\jmeter.bat'
  if (Test-Path $candidato) { $JMeter = (Resolve-Path $candidato).Path }
}
if (-not $JMeter -or -not (Test-Path $JMeter)) {
  throw 'No se encontró jmeter.bat: define JMETER_HOME o pasa -JMeter <ruta\bin\jmeter.bat>'
}

# Credenciales del admin desde el .env (solo las dos claves necesarias, sin imprimirlas).
foreach ($clave in 'ADMIN_EMAIL', 'ADMIN_PASSWORD') {
  if (-not [Environment]::GetEnvironmentVariable($clave)) {
    $linea = Get-Content (Join-Path $raiz '.env') | Where-Object { $_ -match "^$clave=" } | Select-Object -First 1
    if (-not $linea) { throw "Falta $clave en el entorno o en .env" }
    [Environment]::SetEnvironmentVariable($clave, ($linea -replace "^$clave=", '').Trim('"', "'", ' '), 'Process')
  }
}

# El back debe estar arriba y conectado a la base local.
try {
  $salud = Invoke-RestMethod -Uri "$UrlBack/health/db" -TimeoutSec 5
  if ($salud.baseDeDatos -ne 'conectada') { throw 'sin base' }
} catch {
  throw "El back no responde en $UrlBack/health/db. Arráncalo con RATE_LIMIT_ENABLED=false (ver README)."
}

if (-not $env:HEAP) { $env:HEAP = '-Xms512m -Xmx1g -XX:MaxMetaspaceSize=256m' }  # 1 GB alcanzó para 300 hilos
$resultados = Join-Path $dirJm 'resultados'
$reportes = Join-Path $dirJm 'reportes'
New-Item -ItemType Directory -Force $resultados, $reportes | Out-Null

function Invoke-Corrida([string]$nombre, [string[]]$props) {
  $jtl = Join-Path $resultados "$nombre.jtl"
  $log = Join-Path $resultados "$nombre.log"
  $html = Join-Path $reportes $nombre
  foreach ($ruta in $jtl, $log) { if (Test-Path $ruta) { Remove-Item $ruta -Force -Confirm:$false } }
  if (Test-Path $html) { Remove-Item $html -Recurse -Force -Confirm:$false }

  $argumentos = @('-n', '-t', (Join-Path $dirJm 'gimnasio.jmx'),
    '-q', (Join-Path $dirJm "perfiles\$Perfil.properties"),
    '-l', $jtl, '-j', $log, '-e', '-o', $html) + $props + $Extra
  Write-Host "`n=== JMeter: $nombre ($($props -join ' '))" -ForegroundColor Cyan
  & $JMeter @argumentos
  if ($LASTEXITCODE -ne 0) { throw "JMeter terminó con código $LASTEXITCODE en $nombre" }

  node (Join-Path $dirJm 'scripts\resumir-resultados.js') --perfil $Perfil --nombre $nombre --jtl $jtl
  if (-not $SinLimpiar) { node (Join-Path $dirJm 'scripts\limpiar-datos.js') }
}

switch ($Perfil) {
  'estres' {
    foreach ($h in $Escalones) {
      $flujo = [math]::Round($h * 0.70); $lecturas = [math]::Round($h * 0.25); $catalogo = $h - $flujo - $lecturas
      Invoke-Corrida "estres-$h" @("-JhilosFlujo=$flujo", "-JhilosLecturas=$lecturas", "-JhilosCatalogo=$catalogo",
        "-Jjmeter.reportgenerator.report_title=Gimnasio - estrés $h hilos")
    }
  }
  default { Invoke-Corrida $Perfil @() }
}
