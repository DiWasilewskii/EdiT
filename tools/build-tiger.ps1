# Збирає малюнки Тайгера з img/tiger/*.svg у js/tiger-art.js.
#
# Навіщо: щоб Тайгер рухався (кліпав, водив очима за курсором, махав лапою),
# SVG має бути вбудований у сторінку, а не підключений як <img>. Файл js/tiger-art.js
# працює навіть коли сайт відкрито подвійним кліком по index.html (без сервера).
#
# Як запускати після зміни будь-якого img/tiger/*.svg (з кореня репозиторію):
#   powershell -ExecutionPolicy Bypass -File tools/build-tiger.ps1
#
# Що робить: <g id="назва"> → <g class="t-назва"> (за цими класами працюють
# анімації в css/style.css), прибирає решту id і коментарі, стискає в один рядок.
# Ще скрипт ділить парні групи на ліву й праву частини (legs + feet → leg-l/leg-r,
# ears → ear-l/ear-r, raised-paws → raised-paw-l/-r) і збирає вушка, голову та усмішку
# в одну групу head-all, щоб голова рухалась як одне ціле.
# Важливо: групи eye-l/eye-r і pupil-l/pupil-r потрібні для очей — не видаляйте їх у Figma.

$root = Split-Path -Parent $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)
$poses = 'hello', 'happy', 'oops', 'think', 'tip'

# Ділить групу контурів t-$name на t-$part-l і t-$part-r: куди йде контур, вирішує
# x його першої точки (256 — середина малюнка). Складені контури ріже на частини.
function Split-Sides([string]$svg, [string]$name, [string]$part) {
  $m = [regex]::Match($svg, "<g class=""t-$name"">((?:<path[^>]*/>)+)</g>")
  if (-not $m.Success) { return $svg }
  $side = @{ l = ''; r = '' }
  foreach ($p in [regex]::Matches($m.Groups[1].Value, '<path[^>]*/>')) {
    $d = [regex]::Match($p.Value, ' d="([^"]*)"').Groups[1].Value
    $cut = @{ l = ''; r = '' }
    foreach ($sub in [regex]::Matches($d, 'M\s*(-?[\d.]+)[^M]*')) {
      $x = [double]::Parse($sub.Groups[1].Value, [Globalization.CultureInfo]::InvariantCulture)
      if ($x -lt 256) { $cut.l += $sub.Value } else { $cut.r += $sub.Value }
    }
    foreach ($k in 'l', 'r') {
      if ($cut[$k]) { $side[$k] += $p.Value.Replace(" d=""$d""", " d=""$($cut[$k].Trim())""") }
    }
  }
  $new = "<g class=""t-$name""><g class=""t-$part-l"">$($side.l)</g><g class=""t-$part-r"">$($side.r)</g></g>"
  return $svg.Substring(0, $m.Index) + $new + $svg.Substring($m.Index + $m.Length)
}

# Де закінчується група, що починається з позиції $start
function Get-GroupEnd([string]$svg, [int]$start) {
  $depth = 0
  foreach ($t in ([regex]'<g[ >]|</g>').Matches($svg, $start)) {
    if ($t.Value -eq '</g>') { $depth-- } else { $depth++ }
    if ($depth -eq 0) { return $t.Index + $t.Length }
  }
  throw "Незакрита група в SVG"
}

# Вушка + голова + очі + усмішка (вони йдуть у файлі поспіль) → одна група t-head-all
function Join-Head([string]$svg) {
  $head = $svg.IndexOf('<g class="t-head">')
  $start = $svg.IndexOf('<g class="t-ears">')
  if ($start -lt 0) { $start = $head }
  $last = $svg.IndexOf('<g class="t-smile">')
  if ($last -lt 0) { $last = $head }
  $end = Get-GroupEnd $svg $last
  return $svg.Substring(0, $start) + '<g class="t-head-all">' + $svg.Substring($start, $end - $start) + '</g>' + $svg.Substring($end)
}

$out = New-Object System.Text.StringBuilder
[void]$out.Append("/* Згенеровано tools/build-tiger.ps1 з img/tiger/*.svg. Не редагуйте вручну. */`n")
[void]$out.Append("window.TIGER_ART = {`n")

foreach ($pose in $poses) {
  $svg = [IO.File]::ReadAllText((Join-Path $root "img/tiger/$pose.svg"), $utf8)
  $svg = [regex]::Replace($svg, '<!--[\s\S]*?-->', '')
  $svg = $svg -replace '<g id="Generated illustration">', '<g class="t-body">'
  $svg = [regex]::Replace($svg, '<g id="([\w-]+)">', '<g class="t-$1">')
  $svg = [regex]::Replace($svg, '\s+id="[^"]*"', '')
  $svg = [regex]::Replace($svg, '<svg\s+width="\d+"\s+height="\d+"',
    "<svg class=""tiger-svg t-pose-$pose"" aria-hidden=""true"" focusable=""false""")
  $svg = [regex]::Replace($svg, '>\s+<', '><').Trim()
  $svg = $svg.Replace('</g><g class="t-feet">', '')
  $svg = Split-Sides $svg 'legs' 'leg'
  $svg = Split-Sides $svg 'jumping-legs' 'leg'
  $svg = Split-Sides $svg 'ears' 'ear'
  $svg = Split-Sides $svg 'raised-paws' 'raised-paw'
  $svg = Join-Head $svg
  $svg = $svg -replace "'", "\'"
  [void]$out.Append("  $pose`: '$svg',`n")
}
[void]$out.Append("};`n")

[IO.File]::WriteAllText((Join-Path $root 'js/tiger-art.js'), $out.ToString(), $utf8)
Write-Output "js/tiger-art.js: $($poses.Count) poses"
