# Gera os ícones PNG do Prumo (mesmo desenho do img/logo.svg)
Add-Type -AssemblyName System.Drawing
$dest = Join-Path $PSScriptRoot '..\docs\img'

function Desenhar([int]$t, [string]$arquivo, [bool]$mascara) {
  $bmp = New-Object System.Drawing.Bitmap $t, $t
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.Clear([System.Drawing.Color]::Transparent)
  $s = $t / 64.0
  $fundo = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF 0,0), (New-Object System.Drawing.PointF $t,$t), ([System.Drawing.ColorTranslator]::FromHtml('#22487F')), ([System.Drawing.ColorTranslator]::FromHtml('#0B1B33'))
  if ($mascara) { $g.FillRectangle($fundo, 0, 0, $t, $t); $s = $t / 64.0 * 0.78; $off = ($t - 64 * $s) / 2 } else {
    $r = 15 * $s; $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddArc(0, 0, 2*$r, 2*$r, 180, 90); $p.AddArc($t-2*$r, 0, 2*$r, 2*$r, 270, 90); $p.AddArc($t-2*$r, $t-2*$r, 2*$r, 2*$r, 0, 90); $p.AddArc(0, $t-2*$r, 2*$r, 2*$r, 90, 90); $p.CloseFigure()
    $g.FillPath($fundo, $p); $off = 0 }
  $X = { param($v) [single]($off + $v * $s) }
  $creme = [System.Drawing.ColorTranslator]::FromHtml('#F6E3B4')
  $caneta = New-Object System.Drawing.Pen $creme, (2.6 * $s); $caneta.StartCap = 'Round'; $caneta.EndCap = 'Round'
  $g.DrawLine($caneta, (& $X 32), (& $X 7), (& $X 32), (& $X 19))
  $g.FillEllipse((New-Object System.Drawing.SolidBrush $creme), (& $X 29.6), (& $X 5.1), [single](4.8*$s), [single](4.8*$s))
  $ouro = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF (& $X 20),(& $X 20)), (New-Object System.Drawing.PointF (& $X 44),(& $X 56)), ([System.Drawing.ColorTranslator]::FromHtml('#F6CF6E')), ([System.Drawing.ColorTranslator]::FromHtml('#D9952B'))
  $pts = @(@(23.5,20),@(40.5,20),@(44,23.5),@(44,25.7),@(43.2,28.1),@(33.6,55.2),@(32,56.2),@(30.4,55.2),@(20.8,28.1),@(20,25.7),@(20,23.5)) | ForEach-Object { New-Object System.Drawing.PointF (& $X $_[0]), (& $X $_[1]) }
  $g.FillPolygon($ouro, [System.Drawing.PointF[]]$pts)
  $sombra = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(70, 10, 51, 64)), (2 * $s); $sombra.StartCap = 'Round'; $sombra.EndCap = 'Round'
  $g.DrawLine($sombra, (& $X 24), (& $X 26), (& $X 40), (& $X 26))
  $brilho = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(140, 255, 246, 221)), (1.6 * $s); $brilho.StartCap = 'Round'; $brilho.EndCap = 'Round'
  $g.DrawLine($brilho, (& $X 32), (& $X 31), (& $X 32), (& $X 48))
  $bmp.Save((Join-Path $dest $arquivo), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}
Desenhar 192 'icone-192.png' $false
Desenhar 512 'icone-512.png' $false
Desenhar 180 'icone-180.png' $true
Desenhar 512 'icone-mascara-512.png' $true
Write-Output 'Ícones gerados.'
