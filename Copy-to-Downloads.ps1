# Fluff Plush - copy all files to C:\Users\SYS\Downloads\Fluffplush
# Run it by double-clicking "Copy-to-Downloads.bat" (in the same folder as this file).
# It rebuilds every file from the text copies in the "release" folder, checks each
# file's SHA-256 fingerprint, and sorts everything into two folders.

param([string]$Destination = "C:\Users\SYS\Downloads\Fluffplush")

$ErrorActionPreference = "Stop"
$Src = Split-Path -Parent $MyInvocation.MyCommand.Path
$Release = Join-Path $Src "release"

# If C:\Users\SYS does not exist on this PC, use the current user's Downloads folder instead.
$userRoot = Split-Path -Parent (Split-Path -Parent $Destination)
if ($Destination -like "C:\Users\*" -and -not (Test-Path $userRoot)) {
    $Destination = Join-Path (Join-Path $env:USERPROFILE "Downloads") "Fluffplush"
}

$PlayStore = Join-Path $Destination "FluffPlush-PlayStore"
$Promo = Join-Path $Destination "FluffPlush-Promotion"

function Write-Step($text) { Write-Host ""; Write-Host "==> $text" -ForegroundColor Magenta }
function Write-Ok($text) { Write-Host "    OK  $text" -ForegroundColor Green }

function Restore-File($packDir, $entry, $outFile) {
    $parts = Get-ChildItem -Path (Join-Path $packDir $entry.key) -Filter "part-*.js" | Sort-Object Name
    if ($parts.Count -ne $entry.parts) { throw "Missing data chunks for $($entry.name) (found $($parts.Count) of $($entry.parts))" }
    $sb = New-Object System.Text.StringBuilder
    foreach ($p in $parts) {
        $txt = [System.IO.File]::ReadAllText($p.FullName)
        $i = $txt.IndexOf('concat(["') + 9
        $j = $txt.LastIndexOf('"]);')
        [void]$sb.Append($txt.Substring($i, $j - $i))
    }
    $bytes = [System.Convert]::FromBase64String($sb.ToString())
    [System.IO.File]::WriteAllBytes($outFile, $bytes)
    $hash = (Get-FileHash -Algorithm SHA256 -Path $outFile).Hash.ToLower()
    if ($hash -ne $entry.sha256) { throw "Checksum mismatch for $($entry.name) - the download may be incomplete" }
    Write-Ok ("{0}  ({1:N1} MB, checksum OK)" -f $entry.name, ($bytes.Length / 1MB))
}

function Expand-Into($zipFile, $folder) {
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    Expand-Archive -Path $zipFile -DestinationPath $folder -Force
    Remove-Item $zipFile -Force
}

Write-Host "Fluff Plush - copying files to: $Destination" -ForegroundColor Cyan
if (-not (Test-Path (Join-Path $Release "downloads\manifest.json"))) {
    throw "Can't find the 'release' folder next to this script. Unzip the whole project first, then run Copy-to-Downloads.bat from inside it."
}
New-Item -ItemType Directory -Force -Path $PlayStore, $Promo | Out-Null

# ---------------- Folder 1: Google Play ----------------
Write-Step "Folder 1: FluffPlush-PlayStore"
$dl = Join-Path $Release "downloads"
$manifest = Get-Content -Raw (Join-Path $dl "manifest.json") | ConvertFrom-Json
foreach ($e in $manifest) {
    $out = Join-Path $PlayStore $e.name
    Restore-File $dl $e $out
    if ($e.key -eq "store") { Expand-Into $out (Join-Path $PlayStore "store-graphics") }
}
foreach ($f in "KEYSTORE-INFO-KEEP-SECRET.txt", "PUBLISHING-GUIDE.md", "privacy-policy.html") {
    Copy-Item (Join-Path $Release $f) (Join-Path $PlayStore $f) -Force
    Write-Ok $f
}

# Source code (Android project + game), for building future updates
$code = Join-Path $PlayStore "source-code"
$skip = @("node_modules", "release", ".git", ".preview")
if (Get-Command robocopy -ErrorAction SilentlyContinue) {
    robocopy "$Src" "$code" /E /XD $skip /XF "Copy-to-Downloads.ps1" "Copy-to-Downloads.bat" /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copying the source code failed (robocopy code $LASTEXITCODE)" }
} else {
    Get-ChildItem -Path $Src -Recurse -File | Where-Object {
        $rel = $_.FullName.Substring($Src.Length).TrimStart('\', '/')
        $top = ($rel -split '[\\/]')[0]
        ($skip -notcontains $top) -and ($rel -notlike "Copy-to-Downloads.*")
    } | ForEach-Object {
        $rel = $_.FullName.Substring($Src.Length).TrimStart('\', '/')
        $target = Join-Path $code $rel
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
        Copy-Item $_.FullName $target -Force
    }
}
# Put the signing key where android/keystore.properties expects it, so building works right away
$keyDir = Join-Path $code "release\keystore"
New-Item -ItemType Directory -Force -Path $keyDir | Out-Null
Copy-Item (Join-Path $PlayStore "fluffplush-upload-key.jks") (Join-Path $keyDir "fluffplush-upload-key.jks") -Force
Write-Ok "source-code\  (game + Android project, without node_modules - run 'npm install' to rebuild)"

# ---------------- Folder 2: Promotion ----------------
Write-Step "Folder 2: FluffPlush-Promotion"
$pk = Join-Path $Release "promo-kit"
$manifest = Get-Content -Raw (Join-Path $pk "manifest.json") | ConvertFrom-Json
$videos = Join-Path $Promo "videos"
New-Item -ItemType Directory -Force -Path $videos | Out-Null
foreach ($e in $manifest) {
    if ($e.name -like "*.mp4") {
        Restore-File $pk $e (Join-Path $videos $e.name)
    } else {
        $out = Join-Path $Promo $e.name
        Restore-File $pk $e $out
        Expand-Into $out $Promo
    }
}
Copy-Item (Join-Path $Release "PROMO-GUIDE.md") (Join-Path $Promo "PROMO-GUIDE.md") -Force
Write-Ok "PROMO-GUIDE.md"

$readme = @"
FLUFF PLUSH 1.0.0
=================

FluffPlush-PlayStore\   -> everything to publish on Google Play
   FluffPlush-1.0.0.aab            upload this to Google Play
   FluffPlush-1.0.0.apk            install on your phone to test
   fluffplush-upload-key.jks       signing key - BACK IT UP, needed for every update
   KEYSTORE-INFO-KEEP-SECRET.txt   key passwords - keep private
   PUBLISHING-GUIDE.md             step-by-step Play Console guide + store texts
   privacy-policy.html             host this online, paste the link in Play Console
   store-graphics\                 icon 512, feature graphic, phone + tablet screenshots
   source-code\                    the game + Android project for future updates

FluffPlush-Promotion\   -> ads and marketing
   videos\                         vertical 9:16, square 1:1, landscape 16:9 (with music)
   ads\                            30 ready-made ads (feed, story, banner, YouTube, Facebook, Play Store)
   plush-portraits\                28 single plush & floofy images (transparent PNG)
   family-posters-1080x1350\       all 18 members of each family
   screenshots-real-game\          23 real screenshots (home, locked worlds, gifts, ...)
   key-art\                        4 background artworks
   PROMO-GUIDE.md                  where to post what, captions, hashtags, ad rules
"@
Set-Content -Path (Join-Path $Destination "README.txt") -Value $readme -Encoding UTF8

$files = (Get-ChildItem -Path $Destination -Recurse -File).Count
$size = (Get-ChildItem -Path $Destination -Recurse -File | Measure-Object -Property Length -Sum).Sum / 1MB
Write-Host ""
Write-Host ("DONE!  {0} files ({1:N0} MB) are now in:" -f $files, $size) -ForegroundColor Green
Write-Host "   $PlayStore"
Write-Host "   $Promo"
if ($env:OS -eq "Windows_NT") { Start-Process explorer.exe $Destination }
