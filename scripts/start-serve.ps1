# Keep the agent server running so its cron schedule can fire.
# Prefer the daily Task Scheduler poll (run-draw-poll.ps1) on a desktop PC.
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

. (Join-Path $PSScriptRoot "load-env.ps1") -ProjectRoot $ProjectRoot

if (-not $env:TELEGRAM_BOT_TOKEN -or -not $env:TELEGRAM_CHAT_ID) {
  Write-Error "TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing (.env or .env.local)."
  exit 1
}

Write-Host "Serving Draw_Updates_Bot on http://127.0.0.1:3000 (Ctrl+C to stop)"
Write-Host "Cron poll-draws: 0 12 * * * UTC (~09:00 America/Sao_Paulo)"
& npm.cmd exec --yes -- agent-sdk serve --dir $ProjectRoot --mode single --port 3000
