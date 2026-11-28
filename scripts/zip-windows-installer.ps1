$ErrorActionPreference = 'Stop'

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$distDirectory = Join-Path $projectRoot 'dist'
$installer = Get-ChildItem -LiteralPath $distDirectory -Filter '*Setup*.exe' -File |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

if (-not $installer) {
    throw "No Windows setup executable was found in $distDirectory"
}

$zipPath = Join-Path $distDirectory ($installer.BaseName + '.zip')
Compress-Archive -LiteralPath $installer.FullName -DestinationPath $zipPath -Force
Write-Output "Created $zipPath"
