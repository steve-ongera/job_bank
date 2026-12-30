# reorganize.ps1 - run from the frontend root (the folder that contains src)
#   -DryRun  shows what would change without touching anything
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'

$root   = (Get-Location).Path
$src    = Join-Path $root 'src'
$pages  = Join-Path $src 'pages'
$styles = Join-Path $src 'styles'
if (-not (Test-Path $pages)) { throw "src/pages not found. Run this from the frontend root." }

$authPages = 'Login','Register','RegisterEmployer','ForgotPassword','ResetPassword','VerifyEmail'
$keep      = 'admin','employer','website','auth'
$utf8      = New-Object System.Text.UTF8Encoding($false)

function Full($p) { [IO.Path]::GetFullPath($p) }

function RelPath($fromDir, $to) {
    $a = @((Full $fromDir) -split '[\\/]' | Where-Object { $_ })
    $b = @((Full $to)      -split '[\\/]' | Where-Object { $_ })
    $i = 0
    while ($i -lt $a.Count -and $i -lt $b.Count -and $a[$i] -eq $b[$i]) { $i++ }
    $parts = @()
    for ($j = $i; $j -lt $a.Count; $j++) { $parts += '..' }
    for ($j = $i; $j -lt $b.Count; $j++) { $parts += $b[$j] }
    $r = $parts -join '/'
    if (-not $r.StartsWith('..')) { $r = "./$r" }
    return $r
}

# ---------- 1. Plan the moves ----------
$map = @{}   # old full path -> new full path

foreach ($f in Get-ChildItem $src -Recurse -File -Filter *.css) {
    $map[$f.FullName] = Full (Join-Path $styles $f.Name)
}

foreach ($item in Get-ChildItem $pages) {
    if ($item.PSIsContainer) {
        if ($keep -contains $item.Name) { continue }
        $files = Get-ChildItem $item.FullName -Recurse -File
    } else {
        $files = $item
    }
    foreach ($f in $files) {
        if ($f.Extension -eq '.css') { continue }
        $rel = $f.FullName.Substring((Full $pages).Length + 1)
        $folder = 'website'
        if ($authPages -contains ($item.Name -split '\.')[0]) { $folder = 'auth' }
        $map[$f.FullName] = Full (Join-Path (Join-Path $pages $folder) $rel)
    }
}

foreach ($k in @($map.Keys)) { if ($map[$k] -eq $k) { $map.Remove($k) } }

# Stop before touching anything if two files would collide
$dupes = $map.Values | Group-Object | Where-Object { $_.Count -gt 1 }
if ($dupes) { throw "Two files share a name, rename one first: $($dupes.Name -join ', ')" }
foreach ($v in $map.Values) { if (Test-Path $v) { throw "Target already exists: $v" } }

# ---------- 2. Work out the new import paths ----------
$pattern = '(?<pre>\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\(\s*|\bmock\(\s*|\bnew\s+URL\(\s*|@(?:import|source|config|reference)\s+(?:url\(\s*)?|\burl\(\s*)(?<q>["'']?)(?<spec>[^"''()\s;]+)\k<q>'
$edits = @{}

$code = Get-ChildItem $src -Recurse -File | Where-Object { '.js','.jsx','.ts','.tsx','.css' -contains $_.Extension }
foreach ($file in $code) {
    $old    = $file.FullName
    $new    = $old; if ($map.ContainsKey($old)) { $new = $map[$old] }
    $oldDir = Split-Path $old
    $newDir = Split-Path $new
    $isCss  = $file.Extension -eq '.css'
    $text   = [IO.File]::ReadAllText($old)

    $result = [regex]::Replace($text, $pattern, [System.Text.RegularExpressions.MatchEvaluator]{
        param($m)
        $spec = $m.Groups['spec'].Value
        $relative = $spec -match '^\.\.?(/|$)'
        if (-not $relative -and -not ($isCss -and $spec -notmatch '^(/|#|~|@|[a-z]+:)')) { return $m.Value }

        $clean  = ($spec -split '[?#]')[0]
        $suffix = $spec.Substring($clean.Length)
        $base   = Full (Join-Path $oldDir $clean)

        $target = $null; $added = ''
        foreach ($ext in '', '.js', '.jsx', '.ts', '.tsx', '.json', '.css', '/index.js', '/index.jsx', '/index.ts', '/index.tsx') {
            $try = Full "$base$ext"
            if (Test-Path $try -PathType Leaf) { $target = $try; $added = $ext; break }
        }
        if (-not $target -and (Test-Path $base -PathType Container)) { $target = $base }
        if (-not $target) {
            if ($relative) { Write-Warning "Check by hand: '$spec' in $old" }
            return $m.Value
        }
        if ($new -eq $old -and -not $map.ContainsKey($target)) { return $m.Value }

        $dest = $target; if ($map.ContainsKey($target)) { $dest = $map[$target] }
        $path = RelPath $newDir $dest
        if ($added -and -not $added.StartsWith('/')) { $path = $path.Substring(0, $path.Length - $added.Length) }
        elseif ($added) { $path = $path -replace '/index\.(js|jsx|ts|tsx)$', '' }
        $q = $m.Groups['q'].Value
        return $m.Groups['pre'].Value + $q + $path + $suffix + $q
    })

    if ($result -cne $text) { $edits[$new] = $result }
}

# index.html may link a stylesheet directly
$html = Join-Path $root 'index.html'
if (Test-Path $html) {
    $text = [IO.File]::ReadAllText($html); $result = $text
    foreach ($k in $map.Keys) {
        if ($k.EndsWith('.css')) {
            $from = (RelPath $root $k).Substring(1)
            $to   = (RelPath $root $map[$k]).Substring(1)
            $result = $result.Replace($from, $to)
        }
    }
    if ($result -cne $text) { $edits[$html] = $result }
}

# ---------- 3. Apply ----------
Write-Host "`nMOVES ($($map.Count))" -ForegroundColor Cyan
$map.Keys | Sort-Object | ForEach-Object { Write-Host "  $(RelPath $root $_)  ->  $(RelPath $root $map[$_])" }
Write-Host "`nFILES WITH UPDATED PATHS ($($edits.Count))" -ForegroundColor Cyan
$edits.Keys | Sort-Object | ForEach-Object { Write-Host "  $(RelPath $root $_)" }

if ($DryRun) { Write-Host "`nDry run: nothing was changed." -ForegroundColor Yellow; return }

foreach ($k in $map.Keys) {
    New-Item -ItemType Directory -Force -Path (Split-Path $map[$k]) | Out-Null
    Move-Item -LiteralPath $k -Destination $map[$k]
}
foreach ($k in $edits.Keys) { [IO.File]::WriteAllText($k, $edits[$k], $utf8) }

Get-ChildItem $pages -Directory -Recurse | Sort-Object { $_.FullName.Length } -Descending |
    Where-Object { -not (Get-ChildItem $_.FullName -Force) } | Remove-Item
Write-Host "`nDone. Now run: npm run build" -ForegroundColor Green