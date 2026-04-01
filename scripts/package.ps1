param(
  [string]$OutDir = ".\\dist",
  [string]$ZipName = "onelab-reconciliation.zip"
)

$ErrorActionPreference = "Stop"

function Ensure-Dir($p) {
  if (-not (Test-Path $p)) { New-Item -ItemType Directory -Path $p | Out-Null }
}

Ensure-Dir $OutDir

Write-Host "Generating data..."
node .\src\generateData.js | Out-Host

Write-Host "Running reconciliation..."
node .\src\reconcile.js | Out-Host

Write-Host "Running tests..."
node .\test\test.js | Out-Host

$zipPath = Join-Path $OutDir $ZipName
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

Write-Host "Creating ZIP at $zipPath"
Compress-Archive -Path @(
  ".\\package.json",
  ".\\README.md",
  ".\\src",
  ".\\test",
  ".\\data",
  ".\\output",
  ".\\docs"
) -DestinationPath $zipPath

Write-Host "Done."
Write-Host "ZIP: $zipPath"
Write-Host ""
Write-Host "PDF tip:"
Write-Host "Open docs\\submission.md in VS Code and use 'Print' (or Markdown Preview -> Print) to save as PDF."

