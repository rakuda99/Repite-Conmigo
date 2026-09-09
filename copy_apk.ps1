$dir = "app\build\outputs\apk\debug"
$apks = Get-ChildItem -Path $dir -Filter "*.apk" | Sort-Object LastWriteTime -Descending
if ($apks.Count -gt 0) {
    $src = $apks[0].FullName
    Write-Host "Found APK: $src" -ForegroundColor Cyan

    Copy-Item $src "RepiteConmigo_Latest.apk" -Force
    Write-Host "Copied to root: RepiteConmigo_Latest.apk" -ForegroundColor Green

    $destFolder = "NEW_APK_FOLDER"
    if (Test-Path $destFolder) {
        Copy-Item $src (Join-Path $destFolder "RepiteConmigo_Latest.apk") -Force
        Copy-Item $src (Join-Path $destFolder $apks[0].Name) -Force
    }

    $d1 = Join-Path $env:USERPROFILE "Desktop\RepiteConmigo_Latest.apk"
    Copy-Item $src $d1 -Force
    Write-Host "Copied to Desktop: $d1" -ForegroundColor Green

    $d2 = Join-Path $env:USERPROFILE "OneDrive\سطح المكتب\RepiteConmigo_Latest.apk"
    if (Test-Path (Split-Path $d2)) {
        Copy-Item $src $d2 -Force
        Write-Host "Copied to OneDrive Desktop: $d2" -ForegroundColor Green
    }
} else {
    Write-Error "No APK found in $dir"
}
