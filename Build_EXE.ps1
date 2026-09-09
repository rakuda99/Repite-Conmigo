$ErrorActionPreference = "Stop"

# Terminate any running instances to release file locks
Stop-Process -Name "Repite Conmigo*", "electron" -ErrorAction SilentlyContinue

$projectRoot = "C:\MY DATA\MY APP\Repite Conmigo"
$webAppDir = Join-Path $projectRoot "web-app"
$counterFile = Join-Path $projectRoot "build_counter.txt"

# Read / increment version number
$ver = 1
if (Test-Path $counterFile) {
    $val = (Get-Content $counterFile).Trim()
    [int]$parsed = 0
    if ([int]::TryParse($val, [ref]$parsed)) {
        $ver = $parsed + 1
    }
}
Set-Content -Path $counterFile -Value $ver

Write-Host "========================================================" -ForegroundColor Green
Write-Host " Building Repite Conmigo Desktop EXE - Version v$ver" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green

Set-Location $webAppDir

Write-Host "`n[1/2] Building Web App (Vite)..." -ForegroundColor Yellow
npm run build

Write-Host "`n[2/2] Packaging Windows Executable (Electron)..." -ForegroundColor Yellow
npx electron-builder --win portable

$distElectron = Join-Path $webAppDir "dist-electron"
$foundExes = Get-ChildItem -Path $distElectron -Filter "*.exe" -File | Where-Object { $_.Name -notlike "*builder*" } | Sort-Object LastWriteTime -Descending

if ($foundExes.Count -eq 0) {
    throw "No generated .exe found in $distElectron"
}

$exeSource = $foundExes[0].FullName
$outputExeName = "Repite_Conmigo_v$ver.exe"

$destRoot = Join-Path $projectRoot $outputExeName
$desktopPath1 = Join-Path $env:USERPROFILE "OneDrive\سطح المكتب\$outputExeName"
$desktopPath2 = Join-Path $env:USERPROFILE "Desktop\$outputExeName"

Copy-Item -Path $exeSource -Destination $destRoot -Force
Write-Host "Copied to Project Root: $destRoot" -ForegroundColor Cyan

$onedriveDesktop = Join-Path $env:USERPROFILE "OneDrive\سطح المكتب"
if (Test-Path $onedriveDesktop) {
    Copy-Item -Path $exeSource -Destination $desktopPath1 -Force
    Write-Host "Copied to Desktop: $desktopPath1" -ForegroundColor Cyan
}

$stdDesktop = Join-Path $env:USERPROFILE "Desktop"
if (Test-Path $stdDesktop) {
    Copy-Item -Path $exeSource -Destination $desktopPath2 -Force
    Write-Host "Copied to Desktop: $desktopPath2" -ForegroundColor Cyan
}

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host " BUILD SUCCESSFUL! Created: $outputExeName" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green
