# Send upcoming draws digest to the configured Telegram group.
$ErrorActionPreference = "Continue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

. (Join-Path $PSScriptRoot "load-env.ps1") -ProjectRoot $ProjectRoot

if (-not $env:TELEGRAM_BOT_TOKEN -or -not $env:TELEGRAM_CHAT_ID) {
  Write-Error "TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing."
  exit 1
}

$outFile = Join-Path $env:TEMP ("draw-upcoming-out-" + [guid]::NewGuid().ToString() + ".txt")
$errFile = Join-Path $env:TEMP ("draw-upcoming-err-" + [guid]::NewGuid().ToString() + ".txt")
try {
  $proc = Start-Process -FilePath "npm.cmd" `
    -ArgumentList @(
      "exec", "--yes", "--", "agent-sdk",
      "tool", "call",
      "--dir", $ProjectRoot,
      "send_upcoming_draws",
      "--input={}",
      "--json"
    ) `
    -WorkingDirectory $ProjectRoot `
    -NoNewWindow -Wait -PassThru `
    -RedirectStandardOutput $outFile `
    -RedirectStandardError $errFile
  if (Test-Path $outFile) { Get-Content -Raw $outFile | Write-Host }
  if (Test-Path $errFile) { Get-Content -Raw $errFile | Write-Host }
  exit $proc.ExitCode
}
finally {
  Remove-Item -Force $outFile, $errFile -ErrorAction SilentlyContinue
}
