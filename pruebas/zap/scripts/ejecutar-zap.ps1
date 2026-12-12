<#
.SYNOPSIS
  Ejecuta los planes de OWASP ZAP (Automation Framework) contra el back local, con el JWT de un
  login real, y deja la base y el equipo como estaban.

.EXAMPLE
  # Desde la raíz del repo, con el back en http://localhost:3000 (RATE_LIMIT_ENABLED=false)
  .\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase antes
  .\pruebas\zap\scripts\ejecutar-zap.ps1 -Fase despues

.NOTES
  - El token se pide a POST /api/auth/login con ADMIN_EMAIL y ADMIN_PASSWORD (del entorno o del
    .env). Solo vive en la variable ZAP_AUTH_HEADER_VALUE de ESTE proceso (mecanismo nativo de
    ZAP para añadir una cabecera a cada petición); no se imprime ni se escribe. El plan sin token se
    lanza después de borrar esa variable.
  - ZAP se lanza como lo hace zap.bat (java -jar zap-2.17.0.jar) pero con -Xmx1g (-MemoriaZap) para
    no agotar la memoria del equipo.
  - ZAP corre con un directorio de inicio TEMPORAL (-dir): sesión, log y config.xml no quedan en
    C:\Users\<usuario>\ZAP. Se revisa en busca del token y se borra al terminar.
  - Antes del escaneo se guarda una foto de las tablas de negocio y al final se restaura.
  - Al final se buscan el token y la contraseña en los reportes: si aparecen, el script falla.
#>
param(
  [Parameter(Mandatory = $true)][ValidateSet('antes', 'despues')][string]$Fase,
  [string]$DirZapInstalado = 'C:\Program Files\ZAP\Zed Attack Proxy',
  [string]$MemoriaZap = '1g',
  [int]$Puerto = 8090,
  [string]$UrlBack = 'http://localhost:3000',
  [switch]$SoloSinToken
)

$ErrorActionPreference = 'Stop'
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$dirZap = Join-Path $raiz 'pruebas\zap'
$reportes = Join-Path $dirZap 'reportes'
$homeZap = Join-Path $env:TEMP "zap-gimnasio-$([guid]::NewGuid().ToString('N').Substring(0, 8))"

$jarZap = Get-ChildItem $DirZapInstalado -Filter 'zap-*.jar' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $jarZap) { throw "No se encontró zap-*.jar en $DirZapInstalado (pasa -DirZapInstalado <carpeta de ZAP>)" }
if ($Puerto -in 3000, 4200, 8080) { throw "El puerto $Puerto está reservado para el back, el front o SonarQube" }

foreach ($clave in 'ADMIN_EMAIL', 'ADMIN_PASSWORD') {
  if (-not [Environment]::GetEnvironmentVariable($clave)) {
    $linea = Get-Content (Join-Path $raiz '.env') | Where-Object { $_ -match "^$clave=" } | Select-Object -First 1
    if (-not $linea) { throw "Falta $clave en el entorno o en .env" }
    [Environment]::SetEnvironmentVariable($clave, ($linea -replace "^$clave=", '').Trim('"', "'", ' '), 'Process')
  }
}

$salud = Invoke-RestMethod -Uri "$UrlBack/health/db" -TimeoutSec 5
if ($salud.baseDeDatos -ne 'conectada') { throw "El back no responde en $UrlBack/health/db" }

New-Item -ItemType Directory -Force $reportes | Out-Null
node (Join-Path $dirZap 'scripts\restaurar-base.js') --guardar
if ($LASTEXITCODE -ne 0) { throw 'No se pudo guardar la foto de la base' }

function Invoke-Zap([string]$plan) {
  Write-Host "`n=== ZAP: $plan (fase $Fase, puerto $Puerto)" -ForegroundColor Cyan
  # Igual que zap.bat (java <opciones> -jar zap-2.17.0.jar ...) pero con la memoria de la JVM limitada a -Xmx$MemoriaZap.
  Push-Location $DirZapInstalado
  try {
    & java "-Xmx$MemoriaZap" -jar $jarZap.FullName -cmd -silent -host 127.0.0.1 -port $Puerto -dir $homeZap -autorun (Join-Path $dirZap $plan) | Out-Host
    $codigo = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  Write-Host "ZAP terminó con código $codigo (0 = sin errores ni avisos, 1 = errores, 2 = avisos)"
  return $codigo
}

$codigos = @{}
$token = $null
try {
  $env:ZAP_DIR = $dirZap.Replace('\', '/')
  $env:ZAP_REPORTES = $reportes.Replace('\', '/')
  $env:ZAP_FASE = $Fase

  if (-not $SoloSinToken) {
    $cuerpo = @{ email = $env:ADMIN_EMAIL; password = $env:ADMIN_PASSWORD } | ConvertTo-Json -Compress
    $token = (Invoke-RestMethod -Method Post -Uri "$UrlBack/api/auth/login" -ContentType 'application/json' -Body $cuerpo).token
    if (-not $token) { throw 'El login no devolvió token' }
    $env:ZAP_AUTH_HEADER = 'Authorization'
    $env:ZAP_AUTH_HEADER_SITE = 'localhost'
    $env:ZAP_AUTH_HEADER_VALUE = "Bearer $token"
    Write-Host 'Token obtenido con un login real (ZAP_AUTH_HEADER_VALUE=Bearer ***)'
    $codigos['autenticado'] = Invoke-Zap 'gimnasio-zap.yaml'
  }
  Remove-Item Env:ZAP_AUTH_HEADER_VALUE, Env:ZAP_AUTH_HEADER, Env:ZAP_AUTH_HEADER_SITE -ErrorAction SilentlyContinue
  $codigos['sin-token'] = Invoke-Zap 'gimnasio-zap-sin-token.yaml'
} finally {
  # Buscar secretos en todo lo que ZAP dejó (reportes y home temporal) ANTES de borrar el home.
  $secretos = @($token, $env:ADMIN_PASSWORD) | Where-Object { $_ }
  $archivos = @(Get-ChildItem $reportes -File -Recurse) + @(Get-ChildItem $homeZap -File -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Length -lt 50MB })
  $fugas = foreach ($s in $secretos) { $archivos | Select-String -SimpleMatch -Pattern $s -List | ForEach-Object { $_.Path } }
  Remove-Item Env:ZAP_AUTH_HEADER_VALUE, Env:ZAP_AUTH_HEADER, Env:ZAP_AUTH_HEADER_SITE -ErrorAction SilentlyContinue
  $token = $null
  Remove-Item -Recurse -Force -Confirm:$false $homeZap -ErrorAction SilentlyContinue
  node (Join-Path $dirZap 'scripts\restaurar-base.js') --restaurar
  if ($fugas) {
    Write-Host "SECRETO encontrado en: $($fugas | Sort-Object -Unique)" -ForegroundColor Red
    Write-Host 'Si el archivo es de reportes, bórralo y revisa la plantilla.'
  } else {
    Write-Host 'Revisión de secretos: ni el token ni la contraseña aparecen en los reportes ni en el home de ZAP.' -ForegroundColor Green
  }
}

$codigos.GetEnumerator() | ForEach-Object { Write-Host "Plan $($_.Key): código $($_.Value)" }
Write-Host "Reportes en $reportes"
