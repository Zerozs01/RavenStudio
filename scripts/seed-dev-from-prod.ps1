# One-Way Read-Only Seed: Copy non-manuscript library assets from Production Vault to Dev Sandbox
# Never modifies the Production directory.

param(
    [string]$SourceVault = (Join-Path ([Environment]::GetFolderPath("MyDocuments")) "RavenVault"),
    [string]$DevVault = (Join-Path ([Environment]::GetFolderPath("MyDocuments")) "RavenStudio-Dev")
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $SourceVault)) {
    Write-Warning "Source vault not found at: $SourceVault"
    exit 0
}

if (-not (Test-Path $DevVault)) {
    New-Item -ItemType Directory -Path $DevVault -Force | Out-Null
}

# Copy only shared worldbuilding/asset folders (leave Production documents untouched)
$foldersToSeed = @(
    "characters",
    "places",
    "research",
    "research_files",
    "assets",
    "atlas",
    "tags",
    "archive",
    "ideas",
    "poses",
    "canvas_assets",
    ".canvas_assets",
    "metadata"
)

foreach ($folder in $foldersToSeed) {
    $src = Join-Path $SourceVault $folder
    $dst = Join-Path $DevVault $folder
    if (Test-Path $src) {
        Write-Host "Seeding '$folder' -> $dst"
        if (-not (Test-Path $dst)) {
            New-Item -ItemType Directory -Path $dst -Force | Out-Null
        }
        Copy-Item -Path (Join-Path $src "*") -Destination $dst -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$sqliteSeedScript = Join-Path $scriptDir "seed-dev-sqlite.mjs"
if (Test-Path $sqliteSeedScript) {
    Write-Host "Seeding non-manuscript SQLite tables -> Dev DB..."
    node $sqliteSeedScript
}

Write-Host "Done! Dev sandbox seeded safely from Production (read-only copy)."
