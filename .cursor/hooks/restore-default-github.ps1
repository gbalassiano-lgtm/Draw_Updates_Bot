# Restore the shared/default GitHub CLI account when leaving this project session.
$ErrorActionPreference = "SilentlyContinue"
$DefaultUser = "adivino-coder"

# Consume hook stdin so the pipe does not hang.
[Console]::In.ReadToEnd() | Out-Null

$gh = Get-Command gh -ErrorAction SilentlyContinue
if (-not $gh) {
  Write-Output "{}"
  exit 0
}

$status = & gh auth status 2>&1 | Out-String
if ($status -notmatch [regex]::Escape($DefaultUser)) {
  Write-Output "{}"
  exit 0
}

& gh auth switch --user $DefaultUser 2>&1 | Out-Null
Write-Output "{}"
exit 0
