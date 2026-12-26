# Alma en tu Windows: la instala, la revisa o la quita.
# Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md)
#
#   instalar.ps1             instala o actualiza (se puede correr las veces que haga falta)
#   instalar.ps1 -Estado     dice si está lista, sin cambiar nada
#   instalar.ps1 -Quitar     la quita: el programa, sus llaves y el arranque
#   instalar.ps1 -SoloProgramas   sin llaves ni arranque (lo usa la revisión de GitHub en un Windows de verdad)
#
# Todo queda en tu usuario (%LOCALAPPDATA%\Alma). No pide permisos de administrador ni abre puertos.
param([switch]$Estado, [switch]$Quitar, [switch]$SoloProgramas)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Repo = 'jforce15-coder/Hub-Spacioam'
$Alma = Join-Path $env:LOCALAPPDATA 'Alma'
$Puente = Join-Path $Alma 'puente'
$Py = Join-Path $Alma 'venv\Scripts\python.exe'
$Pyw = Join-Path $Alma 'venv\Scripts\pythonw.exe'
$Script = Join-Path $Puente 'alma_windows.py'
$Arranque = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'

function Paso($t) { Write-Host "`n> $t" -ForegroundColor Cyan }
function Bien($t) { Write-Host "  OK  $t" -ForegroundColor Green }
function Falla($t) { Write-Host "`n  $t" -ForegroundColor Red; exit 1 }
function Correr($exe, [string[]]$con, $si) { & $exe @con; if ($LASTEXITCODE -ne 0) { Falla $si } }
function Parar-Puente {
  Get-CimInstance Win32_Process -Filter "Name='pythonw.exe' OR Name='python.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains($Script) } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

if ($env:OS -ne 'Windows_NT') { Falla 'Esto es para Windows.' }
if ([Environment]::OSVersion.Version.Major -lt 10) { Falla 'Hace falta Windows 10 u 11.' }
if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64') { Falla 'Hace falta un Windows de 64 bits con procesador Intel o AMD, y abrir PowerShell normal (no la de x86).' }

if ($Estado) {
  if (-not (Test-Path $Script)) { Falla 'Alma no está instalada en esta computadora.' }
  $h = & $Py -I $Script hay-llaves | ConvertFrom-Json
  Write-Host "  Llave del puente: $(if ($h.puente) { 'sí' } else { 'falta' }) | Llave de Anthropic: $(if ($h.anthropic) { 'sí' } else { 'falta' })"
  $vivo = @(Get-CimInstance Win32_Process -Filter "Name='pythonw.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($Script) }).Count -gt 0
  Write-Host "  Corriendo: $(if ($vivo) { 'sí' } else { 'no (entra otra vez a Windows o corre el instalador)' })"
  $reg = Join-Path $Alma 'registro\puente.log'
  if (Test-Path $reg) { Write-Host '  Lo último que anotó:'; Get-Content $reg -Tail 3 -Encoding UTF8 | ForEach-Object { "    $_" } }
  exit 0
}
if ($Quitar) {
  Parar-Puente
  Remove-ItemProperty -Path $Arranque -Name 'AlmaPuente' -ErrorAction SilentlyContinue
  if (Test-Path $Py) { & $Py -I $Script borrar-llaves }
  if (Test-Path $Alma) { Remove-Item $Alma -Recurse -Force }
  Bien 'Alma ya no está en esta computadora. Python se queda (lo quitas en Aplicaciones, si quieres).'
  exit 0
}
$yo = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $SoloProgramas -and $yo.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Falla 'Abre PowerShell normal, sin «Ejecutar como administrador»: Alma no debe tener esos permisos.'
}

Paso 'Python 3.12'
function Buscar-Python {
  foreach ($p in @((Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312\python.exe'), (Join-Path $env:ProgramFiles 'Python312\python.exe'))) { if (Test-Path $p) { return $p } }
  if (Get-Command py -ErrorAction SilentlyContinue) {
    try { $p = & py -3.12 -c 'import sys; print(sys.executable)' 2>$null; if ($LASTEXITCODE -eq 0 -and $p) { return $p } } catch { }
  }
  return $null
}
$base = Buscar-Python
if (-not $base) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { Falla 'Instala Python 3.12 (64 bits) desde python.org y corre esto otra vez.' }
  Write-Host '  Lo instalo con winget, solo para tu usuario...'
  & winget install --id Python.Python.3.12 -e --source winget --scope user --silent --accept-package-agreements --accept-source-agreements
  $base = Buscar-Python
  if (-not $base) { Falla 'No quedó instalado Python 3.12. Instálalo desde python.org y corre esto otra vez.' }
}
Bien $base

Paso 'Los archivos de Alma'
$Archivos = [ordered]@{
  'instalar/windows/requisitos.txt' = 'requisitos.txt'
  'instalar/windows/puente/alma_windows.py' = 'puente\alma_windows.py'
  'instalar/windows/puente/cerebro.py' = 'puente\cerebro.py'
  'instalar/windows/puente/reglas.py' = 'puente\reglas.py'
  'instalar/windows/puente/manos_windows.py' = 'puente\manos_windows.py'
  'instalar/windows/puente/ventana.py' = 'puente\ventana.py'
  'instalar/mac-ia-local/puente/alma-puente.py' = 'puente\alma_puente.py'
  'js/alma-client.js' = 'alma-client.js'
}
Parar-Puente
New-Item -ItemType Directory -Force -Path $Puente | Out-Null
$aqui = if ($PSScriptRoot) { Join-Path $PSScriptRoot '..\..' } else { '' }
$local = $aqui -and (Test-Path (Join-Path $aqui 'js\alma-client.js'))
if (-not $local) {   # sin el repo al lado: todos los archivos salen del mismo commit
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $sha = (Invoke-RestMethod "https://api.github.com/repos/$Repo/commits/main" -Headers @{ 'User-Agent' = 'alma-instalador' }).sha
  if ($sha -notmatch '^[0-9a-f]{40}$') { Falla 'GitHub no contestó bien. Prueba en unos minutos.' }
}
foreach ($a in $Archivos.Keys) {
  $a_donde = Join-Path $Alma $Archivos[$a]
  if ($local) { Copy-Item (Join-Path $aqui $a) $a_donde -Force }
  else { Invoke-WebRequest "https://raw.githubusercontent.com/$Repo/$sha/$a" -OutFile $a_donde -UseBasicParsing }
}
$cliente = Get-Content (Join-Path $Alma 'alma-client.js') -Raw -Encoding UTF8
if ($cliente -notmatch 'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec') { Falla 'No encontré la dirección del Hub.' }
$config = @{ hub = $Matches[0]; mac = $env:COMPUTERNAME } | ConvertTo-Json
[IO.File]::WriteAllText((Join-Path $Alma 'puente.json'), $config)
Remove-Item (Join-Path $Alma 'alma-client.js')
Bien $Alma

Paso 'Lo que mueve el mouse y mira la pantalla (versiones fijas, huellas revisadas)'
if (-not (Test-Path $Py)) { Correr $base @('-I', '-m', 'venv', (Join-Path $Alma 'venv')) 'No pude preparar Python para Alma.' }
Correr $Py @('-I', '-m', 'pip', 'install', '--disable-pip-version-check', '--quiet', '--only-binary', ':all:', '--require-hashes', '-r', (Join-Path $Alma 'requisitos.txt')) 'No pude instalar los programas (sin internet o una huella no coincide). Prueba otra vez.'
Bien 'Listos'
Paso 'Prueba: ver la pantalla'
Correr $Py @('-I', $Script, '--revisar') 'No pude ver la pantalla.'
Bien 'La veo'
if ($SoloProgramas) { exit 0 }

$hay = & $Py -I $Script hay-llaves | ConvertFrom-Json
Paso 'Tu llave de Anthropic'
Write-Host '  Alma le manda a Claude (Anthropic) fotos de tu pantalla mientras hace una tarea. Se paga por uso con tu llave.'
if (-not $hay.anthropic -or (Read-Host '  Ya hay una guardada. ¿La cambio? (s/n)') -eq 's') {
  Write-Host '  Créala en console.anthropic.com > API Keys y cópiala.'
  Start-Process 'https://console.anthropic.com/settings/keys'
  Correr $Py @('-I', $Script, 'llave-anthropic') 'No quedó guardada. Corre esto otra vez.'
}
Bien 'Guardada en el Administrador de credenciales de Windows'

Paso 'Conectar esta computadora con Alma'
if (-not $hay.puente -or (Read-Host '  Ya estaba conectada. ¿Hago una llave nueva? (s/n)') -eq 's') {
  Correr $Py @('-I', $Script, 'llave-nueva') 'No pude crear la llave.'
  Write-Host '  La llave está copiada (no se muestra). Se abre Alma en tu navegador:'
  Write-Host '    1. Entra con tu cuenta.   2. Ajustes > Llaves > Tu Windows.   3. Pega (Ctrl+V) y guarda.'
  Start-Process 'https://hub.spacioam.com/alma/inicio.html#ajustes-llaves'
  Read-Host '  Cuando diga «Conectada», pulsa Enter' | Out-Null
  & $Py -I $Script vaciar-portapapeles
}
Bien 'Conectada'

Paso 'Que arranque sola'
New-ItemProperty -Path $Arranque -Name 'AlmaPuente' -PropertyType String -Force -Value "`"$Pyw`" -I `"$Script`"" | Out-Null
& $Py -I $Script --una-vez
Start-Process $Pyw -ArgumentList '-I', "`"$Script`""
Bien 'Corriendo'
Write-Host "`n  Falta encenderla: app de Alma > Ajustes > Diagnóstico > «Computadora conectada»."
Write-Host '  Luego escríbele a Alma: «en mi Windows, abre el Bloc de notas y escribe hola».'
Write-Host '  Para pararla: el botón Parar, la tecla Esc, mover el mouse, o escribirle «para».'
