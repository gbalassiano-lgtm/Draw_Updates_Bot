# Switch GitHub CLI to the project owner account for this workspace.
$ErrorActionPreference = "SilentlyContinue"
$ProjectUser = "gbalassiano-lgtm"

# Consume hook stdin so the pipe does not hang.
[Console]::In.ReadToEnd() | Out-Null

$gh = Get-Command gh -ErrorAction SilentlyContinue
if (-not $gh) {
  Write-Output "{}"
  exit 0
}

$status = & gh auth status 2>&1 | Out-String
if ($status -notmatch [regex]::Escape($ProjectUser)) {
  Write-Output "{}"
  exit 0
}

& gh auth switch --user $ProjectUser 2>&1 | Out-Null
Write-Output "{}"
exit 0
