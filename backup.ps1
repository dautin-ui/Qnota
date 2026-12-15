param(
  [string]$Version = ''
)

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path

if ([string]::IsNullOrWhiteSpace($Version)) {
  $swPath = Join-Path $dir 'sw.js'
  if (Test-Path $swPath) {
    $swContent = Get-Content $swPath -Raw -Encoding UTF8
    if ($swContent -match "qnota-cache-(v\d+)") {
      $Version = $Matches[1]
    }
  }
}

if ([string]::IsNullOrWhiteSpace($Version)) {
  $Version = 'v_' + (Get-Date -Format 'yyyyMMdd_HHmmss')
}

$versoesDir = Join-Path $dir 'versoes'
$dest = Join-Path $versoesDir $Version

if (Test-Path $dest) {
  $stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
  $dest = Join-Path $versoesDir ("{0}_{1}" -f $Version, $stamp)
}

New-Item -ItemType Directory -Force -Path $dest | Out-Null

$files = @(
  'template.html',
  'styles.css',
  'assets.js',
  'icons.js',
  'calc.js',
  'historico_parser.js',
  'app.js',
  'sw.js',
  'manifest.json',
  'build.ps1',
  'index.html'
)

foreach ($f in $files) {
  $src = Join-Path $dir $f
  if (Test-Path $src) {
    Copy-Item $src (Join-Path $dest $f) -Force
  }
}

Write-Output ("Backup salvo em: " + $dest)
