# Run in PowerShell from this folder.
$ErrorActionPreference = "Stop"
Write-Host "Checking Node..."
node --version
Write-Host "Checking FFmpeg..."
ffmpeg -version | Select-Object -First 1
Write-Host "Installing npm dependencies..."
npm install
Write-Host "Done. Start with: npm start"
