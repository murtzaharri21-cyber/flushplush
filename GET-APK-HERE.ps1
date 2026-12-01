# Fluff Plush – put the APK into C:\Users\SYS\Downloads\Flushplush
# Double-click GET-APK-HERE.bat (next to this file). That's all.
$ErrorActionPreference = "Stop"
$Dest = "C:\Users\SYS\Downloads\Flushplush"
# If that user folder doesn't exist on this PC, fall back to your own Downloads\Flushplush
if (-not (Test-Path "C:\Users\SYS")) {
    $Dest = Join-Path (Join-Path $env:USERPROFILE "Downloads") "Flushplush"
}
$Src = Split-Path -Parent $MyInvocation.MyCommand.Path
$PartsDir = Join-Path $Src "release\downloads\apk"
$Meta = Get-Content -Raw (Join-Path $Src "release\downloads\manifest.json") | ConvertFrom-Json
$Entry = $Meta | Where-Object { $_.key -eq "apk" }

Write-Host "Building $($Entry.name) ..." -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $Dest | Out-Null

$sb = New-Object System.Text.StringBuilder
for ($i = 1; $i -le $Entry.parts; $i++) {
    $p = Join-Path $PartsDir ("part-{0:d2}.js" -f $i)
    $txt = [System.IO.File]::ReadAllText($p)
    $a = $txt.IndexOf('concat(["') + 9
    $b = $txt.LastIndexOf('"]);')
    [void]$sb.Append($txt.Substring($a, $b - $a))
}
$bytes = [System.Convert]::FromBase64String($sb.ToString())
$Out = Join-Path $Dest $Entry.name
[System.IO.File]::WriteAllBytes($Out, $bytes)

$hash = (Get-FileHash -Algorithm SHA256 -Path $Out).Hash.ToLower()
if ($hash -ne $Entry.sha256) { throw "Checksum mismatch - a part file is missing or damaged. Copy the whole project folder again." }

Write-Host ""
Write-Host "DONE! The app is here:" -ForegroundColor Green
Write-Host "  $Out"
Write-Host ""
Write-Host "Copy it to your Android phone (USB, WhatsApp, Google Drive...), then tap it and Install."
Start-Process explorer.exe $Dest
