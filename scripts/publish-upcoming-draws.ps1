# Export public upcoming-draws feed and push to GitHub when it changed.
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

npx --yes tsx ./scripts/publish-upcoming-draws.ts
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
