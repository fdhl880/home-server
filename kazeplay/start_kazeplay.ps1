$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "[KazePlay] Starting local server on http://localhost:8090 ..." -ForegroundColor Cyan
python app.py
