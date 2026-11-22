$port = 8085
$root = "C:\Users\kozar\.gemini\antigravity\scratch\vmp-kapitan"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Output "Server listening on http://localhost:$port/"

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
}

$lastCommitTime = [DateTime]::MinValue

while ($listener.IsListening) {
  $context = $listener.GetContext()
  $req = $context.Request
  $res = $context.Response
  $reqUrl = $req.Url.LocalPath

  # Endpoint pro průběžné ukládání postupu na disk a automatický commit + push na GitHub
  if ($reqUrl -eq "/api/save-progress" -and $req.HttpMethod -eq "POST") {
    try {
      $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
      $body = $reader.ReadToEnd()
      $reader.Close()

      $progressPath = Join-Path $root "progress.json"
      [System.IO.File]::WriteAllText($progressPath, $body, [System.Text.Encoding]::UTF8)

      $forceCommit = $req.QueryString["commit"] -eq "1"
      $now = [DateTime]::UtcNow
      $committed = $false

      # Automatický commit při dokončení bloku, ručním kliknutí, nebo max 1x za 45 sekund při průběžném klikání
      if ($forceCommit -or (($now - $lastCommitTime).TotalSeconds -ge 45)) {
        $lastCommitTime = $now
        $timestamp = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        Start-Job -ScriptBlock {
          param($repoRoot, $ts)
          git -C $repoRoot add -A
          $status = git -C $repoRoot status --porcelain
          if ($status) {
            git -C $repoRoot commit -m "Prubezny commit postupu ($ts)"
            git -C $repoRoot push origin main
          }
        } -ArgumentList $root, $timestamp | Out-Null
        $committed = $true
      }

      $respJson = (@{ ok = $true; committed = $committed; timestamp = (Get-Date).ToString("HH:mm:ss") } | ConvertTo-Json -Compress)
      $bytes = [System.Text.Encoding]::UTF8.GetBytes($respJson)
      $res.ContentType = "application/json; charset=utf-8"
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      $res.StatusCode = 500
    }
    $res.OutputStream.Close()
    continue
  }

  if ($reqUrl -eq "/") { $reqUrl = "/index.html" }
  $filePath = Join-Path $root ($reqUrl.TrimStart('/'))

  if (Test-Path $filePath -PathType Leaf) {
    $ext = [System.IO.Path]::GetExtension($filePath)
    $contentType = $mimeTypes[$ext]
    if (-not $contentType) { $contentType = "application/octet-stream" }
    $res.ContentType = $contentType
    $res.Headers.Add("Cache-Control", "no-cache, no-store, must-revalidate")
    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } else {
    $res.StatusCode = 404
  }
  $res.OutputStream.Close()
}
