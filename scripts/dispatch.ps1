<#
.SYNOPSIS
    Copies compac into your SillyTavern folder (Windows).

.EXAMPLE
    .\scripts\dispatch.ps1                     Debug copy: your open chat, plus the test stories
    .\scripts\dispatch.ps1 -Release            Normal copy: only your open chat, no test stories
    .\scripts\dispatch.ps1 -Remove             Takes compac out of SillyTavern again
    .\scripts\dispatch.ps1 -Path "E:\...\SillyTavern"   Remembers another SillyTavern folder, then copies
#>
param(
    [switch]$Release,
    [switch]$Remove,
    [string]$Path
)
$ErrorActionPreference = 'Stop'

$source = Split-Path $PSScriptRoot -Parent
$pathFile = Join-Path $source '.st-path'

function Stop-WithMessage($text) { Write-Host $text -ForegroundColor Red; exit 1 }

if (-not $Path) {
    if (-not (Test-Path -LiteralPath $pathFile)) { Stop-WithMessage 'Which SillyTavern? Run once with: .\scripts\dispatch.ps1 -Path "E:\...\SillyTavern"' }
    $Path = "$(Get-Content -LiteralPath $pathFile -TotalCount 1)".Trim()
}
$extensions = Join-Path $Path 'public\scripts\extensions\third-party'
if (-not (Test-Path -LiteralPath $extensions)) { Stop-WithMessage "This is not a SillyTavern folder: $Path" }
if ($PSBoundParameters.ContainsKey('Path')) { [IO.File]::WriteAllText($pathFile, (Resolve-Path -LiteralPath $Path).ProviderPath) }

# Only ever deletes a folder that is a compac copy.
$target = Join-Path $extensions 'compac'
if (Test-Path -LiteralPath $target) {
    $manifest = Join-Path $target 'manifest.json'
    if (-not (Test-Path -LiteralPath $manifest) -or -not (Select-String -LiteralPath $manifest -Pattern '"display_name": "compac"' -SimpleMatch -Quiet)) { Stop-WithMessage "Stopped: $target exists but is not compac." }
    if (Test-Path -LiteralPath (Join-Path $target '.git')) { Stop-WithMessage "Stopped: $target is a git checkout. Move it away first." }
    Remove-Item -LiteralPath $target -Recurse -Force
}
if ($Remove) { Write-Host "Removed from $target"; exit 0 }

New-Item -ItemType Directory -Path $target | Out-Null
foreach ($item in 'manifest.json', 'index.js', 'src') {
    Copy-Item -LiteralPath (Join-Path $source $item) -Destination $target -Recurse
}
if (-not $Release) {
    # Runtime examples only. Keep debug/dev and other tooling out of SillyTavern.
    $debugDir = Join-Path $target 'debug'
    New-Item -ItemType Directory -Path $debugDir | Out-Null
    Get-ChildItem -LiteralPath (Join-Path $source 'debug') -File -Filter '*.js' |
        Copy-Item -Destination $debugDir
    [IO.File]::WriteAllText((Join-Path $target 'src\build.js'), "export const DEBUG = true;`n")
}

$kind = if ($Release) { 'normal' } else { 'debug' }
Write-Host "Copied compac ($kind) to $target" -ForegroundColor Green
Write-Host 'Reload SillyTavern in the browser (Ctrl+F5), then open compac from the wand menu.'
