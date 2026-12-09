# Start the Telegram command listener (long-running).
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

. (Join-Path $PSScriptRoot "load-env.ps1") -ProjectRoot $ProjectRoot

if (-not $env:TELEGRAM_BOT_TOKEN -or -not $env:TELEGRAM_CHAT_ID) {
  Write-Error "TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing (.env or .env.local)."
  exit 1
}

$logDir = Join-Path $ProjectRoot ".agent-serve\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir "telegram-listener.log"

$tsx = Join-Path $ProjectRoot "node_modules\.bin\tsx.cmd"
if (-not (Test-Path $tsx)) {
  Write-Error "tsx not found at $tsx (run npm install)."
  exit 1
}

Write-Host "Starting Telegram listener. Logs: $logFile"
& $tsx (Join-Path $ProjectRoot "scripts\telegram-listener.ts") *>> $logFile
