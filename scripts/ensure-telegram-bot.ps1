# Ensure a single Telegram listener is running (for Task Scheduler / manual start).
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

. (Join-Path $PSScriptRoot "load-env.ps1") -ProjectRoot $ProjectRoot

if (-not $env:TELEGRAM_BOT_TOKEN -or -not $env:TELEGRAM_CHAT_ID) {
  Write-Error "TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing."
  exit 1
}

$logDir = Join-Path $ProjectRoot ".agent-serve\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$outLog = Join-Path $logDir "telegram-listener.out.log"
$errLog = Join-Path $logDir "telegram-listener.err.log"
$pidFile = Join-Path $logDir "telegram-listener.pid"
$tsx = Join-Path $ProjectRoot "node_modules\.bin\tsx.cmd"
$listener = Join-Path $ProjectRoot "scripts\telegram-listener.ts"

function Stop-OldListener {
  if (Test-Path $pidFile) {
    $raw = Get-Content -Raw $pidFile -ErrorAction SilentlyContinue
    $oldPid = if ($null -eq $raw) { "" } else { $raw.Trim() }
    if ($oldPid -match '^\d+$') {
      Stop-Process -Id ([int]$oldPid) -Force -ErrorAction SilentlyContinue
    }
    Remove-Item -Force $pidFile -ErrorAction SilentlyContinue
  }
  Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*telegram-listener.ts*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

Stop-OldListener
Start-Sleep -Seconds 1

$proc = Start-Process -FilePath $tsx `
  -ArgumentList @($listener) `
  -WorkingDirectory $ProjectRoot `
  -WindowStyle Hidden `
  -RedirectStandardOutput $outLog `
  -RedirectStandardError $errLog `
  -PassThru

Set-Content -Path $pidFile -Value $proc.Id -Encoding ASCII
Write-Host "Telegram listener started pid=$($proc.Id)"
Write-Host "stdout: $outLog"
Write-Host "stderr: $errLog"
exit 0
