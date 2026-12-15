$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$template = Get-Content (Join-Path $dir 'template.html') -Raw -Encoding UTF8
$styles = Get-Content (Join-Path $dir 'styles.css') -Raw -Encoding UTF8
$assets = Get-Content (Join-Path $dir 'assets.js') -Raw -Encoding UTF8
$icons = Get-Content (Join-Path $dir 'icons.js') -Raw -Encoding UTF8
$calc = Get-Content (Join-Path $dir 'calc.js') -Raw -Encoding UTF8
$parser = Get-Content (Join-Path $dir 'historico_parser.js') -Raw -Encoding UTF8
$app = Get-Content (Join-Path $dir 'app.js') -Raw -Encoding UTF8

$inlineStyles = "<style>`r`n$styles`r`n  </style>"
$inlineScripts = @"
  <!-- Módulos da Aplicação (Empacotados em Arquivo Único para Deploy Direto) -->
  <script>
$assets
  </script>
  <script>
$icons
  </script>
  <script>
$calc
  </script>
  <script>
$parser
  </script>
  <script>
$app
  </script>
"@

$out = $template.Replace('<link rel="stylesheet" href="./styles.css">', $inlineStyles)
$scriptsPlaceholder = @"
  <!-- Módulos da Aplicação -->
  <script src="./assets.js"></script>
  <script src="./icons.js"></script>
  <script src="./calc.js"></script>
  <script src="./historico_parser.js"></script>
  <script src="./app.js"></script>
"@
$out = $out.Replace($scriptsPlaceholder, $inlineScripts)

[System.IO.File]::WriteAllText((Join-Path $dir 'index.html'), $out, [System.Text.UTF8Encoding]::new($false))
Write-Output ("index.html compilado com sucesso: " + (Get-Item (Join-Path $dir 'index.html')).Length + " bytes")
