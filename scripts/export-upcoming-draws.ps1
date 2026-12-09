# Export public/upcoming-draws.json for external consumers (shifts UI, etc.).
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

npx --yes tsx ./scripts/export-upcoming-draws.ts
