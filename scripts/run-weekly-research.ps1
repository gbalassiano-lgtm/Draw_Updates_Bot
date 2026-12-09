# Weekly internet research of official draw calendars.
$ErrorActionPreference = "Continue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

. (Join-Path $PSScriptRoot "load-env.ps1") -ProjectRoot $ProjectRoot

$logDir = Join-Path $ProjectRoot ".agent-serve\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir ("research-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".log")

function Write-Log([string]$Message) {
  $line = "[{0}] {1}" -f (Get-Date -Format "o"), $Message
  Add-Content -Path $logFile -Value $line
  Write-Host $line
}

function Invoke-AgentSdk([string[]]$SdkArgs) {
  $outFile = Join-Path $env:TEMP ("agent-sdk-out-" + [guid]::NewGuid().ToString() + ".txt")
  $errFile = Join-Path $env:TEMP ("agent-sdk-err-" + [guid]::NewGuid().ToString() + ".txt")
  try {
    $proc = Start-Process -FilePath "npm.cmd" `
      -ArgumentList (@("exec", "--yes", "--", "agent-sdk") + $SdkArgs) `
      -WorkingDirectory $ProjectRoot `
      -NoNewWindow -Wait -PassThru `
      -RedirectStandardOutput $outFile `
      -RedirectStandardError $errFile
    $stdout = if (Test-Path $outFile) { Get-Content -Raw $outFile } else { "" }
    $stderr = if (Test-Path $errFile) { Get-Content -Raw $errFile } else { "" }
    return [pscustomobject]@{
      ExitCode = $proc.ExitCode
      StdOut   = $stdout
      StdErr   = $stderr
      Combined = ($stdout + "`n" + $stderr)
    }
  }
  finally {
    Remove-Item -Force $outFile, $errFile -ErrorAction SilentlyContinue
  }
}

if (-not $env:TELEGRAM_BOT_TOKEN -or -not $env:TELEGRAM_CHAT_ID) {
  Write-Log "ERROR: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing (.env or .env.local)."
  exit 1
}

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
  Write-Log "ERROR: npm.cmd not found on PATH."
  exit 1
}

$ProjectGhUser = "gbalassiano-lgtm"
$DefaultGhUser = "adivino-coder"
$previousGhUser = $null
$scriptExitCode = 0

if (Get-Command gh -ErrorAction SilentlyContinue) {
  $statusText = (& gh auth status 2>&1 | Out-String)
  $activeMatch = [regex]::Match(
    $statusText,
    "(?ms)✓ Logged in to github\.com account (\S+).*?- Active account: true"
  )
  if ($activeMatch.Success) {
    $previousGhUser = $activeMatch.Groups[1].Value
  }
  if ($previousGhUser -ne $ProjectGhUser) {
    Write-Log "Switching gh active account: $($previousGhUser) -> $ProjectGhUser"
    & gh auth switch --user $ProjectGhUser 2>&1 | Out-Null
  }
}

function Restore-GitHubAccount {
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { return }
  $restoreUser = if ($previousGhUser) { $previousGhUser } else { $DefaultGhUser }
  $now = (& gh auth status 2>&1 | Out-String)
  if ($now -notmatch [regex]::Escape($restoreUser)) { return }
  $activeMatch = [regex]::Match(
    $now,
    "(?ms)✓ Logged in to github\.com account (\S+).*?- Active account: true"
  )
  if ($activeMatch.Success -and $activeMatch.Groups[1].Value -eq $restoreUser) {
    return
  }
  Write-Log "Restoring gh active account -> $restoreUser"
  & gh auth switch --user $restoreUser 2>&1 | Out-Null
}

$messagesFile = Join-Path $env:TEMP ("draw-research-messages-" + [guid]::NewGuid().ToString() + ".json")
$message = @(
  "Weekly football draw calendar research.",
  "1. Call list_upcoming_draws for the current calendar.",
  "2. Call research_draw_sources (all sources).",
  "3. Compare official pages to the calendar. Only keep competition draws (group / knockout / cup draw ceremonies), never match results.",
  "4. If dates are new or changed, call apply_calendar_updates with upserts (ISO UTC drawAt, stable ids like ucl-2026-27-ko-playoff).",
  "5. Always call publish_upcoming_draws_feed at the end so the shifts schedule raw URL stays current.",
  "6. If you applied updates, send a short Portuguese Telegram summary via send_telegram_alert listing what changed. If nothing changed, do not call send_telegram_alert — reply with one short sentence.",
  "Do not invent draws. Prefer official federation wording; note uncertainty."
) -join "`n"
$messagesJson = ConvertTo-Json @(,$message) -Compress
[System.IO.File]::WriteAllText($messagesFile, $messagesJson)

Write-Log "Starting weekly draw research in $ProjectRoot"
try {
  $run = Invoke-AgentSdk @(
    "run",
    "--dir", $ProjectRoot,
    "--messages-file", $messagesFile,
    "--json"
  )
  Add-Content -Path $logFile -Value $run.Combined
  if ($run.ExitCode -ne 0) {
    Write-Log "ERROR: agent-sdk run failed (exit $($run.ExitCode))."
    $scriptExitCode = $run.ExitCode
    return
  }
  Write-Log "Weekly research finished ok."

  Write-Log "Publishing upcoming-draws feed to GitHub (if changed)."
  $publishOut = Join-Path $env:TEMP "draw-publish-out.txt"
  $publishErr = Join-Path $env:TEMP "draw-publish-err.txt"
  $publishProc = Start-Process -FilePath "powershell.exe" `
    -ArgumentList @(
      "-NoProfile",
      "-ExecutionPolicy", "Bypass",
      "-File", (Join-Path $PSScriptRoot "publish-upcoming-draws.ps1")
    ) `
    -WorkingDirectory $ProjectRoot `
    -NoNewWindow -Wait -PassThru `
    -RedirectStandardOutput $publishOut `
    -RedirectStandardError $publishErr
  if (Test-Path $publishOut) {
    Add-Content -Path $logFile -Value (Get-Content -Raw $publishOut)
  }
  if (Test-Path $publishErr) {
    Add-Content -Path $logFile -Value (Get-Content -Raw $publishErr)
  }
  if ($publishProc.ExitCode -ne 0) {
    Write-Log "ERROR: publish-upcoming-draws failed (exit $($publishProc.ExitCode))."
    $scriptExitCode = $publishProc.ExitCode
    return
  }

  Write-Log "Publish step finished ok."
  $scriptExitCode = 0
}
finally {
  Remove-Item -Force $messagesFile -ErrorAction SilentlyContinue
  Restore-GitHubAccount
}

exit $scriptExitCode
