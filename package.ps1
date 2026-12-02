# Builds dist/cv-scan-<version>.zip for the Chrome Web Store.
# Allowlist, not a blocklist: only files the extension needs at runtime get shipped.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$files = @(
  'manifest.json', 'background.js', 'content.js', 'gemini.js', 'popup.html', 'popup.js',
  'icons/icon16.png', 'icons/icon48.png', 'icons/icon128.png', # not make_icons.py: build tool only
  'guide/index.html', 'guide/2.png', 'guide/3.png', 'guide/4.png', 'guide/5.png'
)
foreach ($f in $files) { if (-not (Test-Path $f)) { throw "Missing file: $f" } }

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Force dist | Out-Null
$zip = Join-Path (Resolve-Path dist) "cv-scan-$version.zip"
if (Test-Path $zip) { Remove-Item $zip }

# entry names are written by hand: Windows tools otherwise store "guide\2.png", which breaks outside Windows
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  foreach ($f in $files) {
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Resolve-Path $f), $f, 'Optimal')
  }
} finally { $archive.Dispose() }
"Created $zip"
