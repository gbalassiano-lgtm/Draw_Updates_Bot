# One-shot day-before draw check. Safe to run from Task Scheduler.
$ErrorActionPreference = "Continue"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

. (Join-Path $PSScriptRoot "load-env.ps1") -ProjectRoot $ProjectRoot

$logDir = Join-Path $ProjectRoot ".agent-serve\logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logFile = Join-Path $logDir ("poll-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".log")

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

Write-Log "Starting draw poll in $ProjectRoot"
try {
  $run = Invoke-AgentSdk @(
    "tool", "call",
    "--dir", $ProjectRoot,
    "dispatch_day_before_alerts",
    "--input={}",
    "--json"
  )
  Add-Content -Path $logFile -Value $run.Combined
  if ($run.ExitCode -ne 0) {
    Write-Log "ERROR: dispatch_day_before_alerts failed (exit $($run.ExitCode))."
    $scriptExitCode = $run.ExitCode
    return
  }
  Write-Log "Day-before dispatch finished ok."
  $scriptExitCode = 0
}
finally {
  Restore-GitHubAccount
}

exit $scriptExitCode
