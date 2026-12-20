Add-Type -AssemblyName System.Drawing

$srcPath = "public\nk-logo.png"
if (Test-Path $srcPath) {
    $src = [System.Drawing.Image]::FromFile($srcPath)

    # 1. Favicon 64x64 PNG
    $bmp64 = New-Object System.Drawing.Bitmap(64, 64)
    $g64 = [System.Drawing.Graphics]::FromImage($bmp64)
    $g64.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g64.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g64.DrawImage($src, 0, 0, 64, 64)
    $g64.Dispose()
    $bmp64.Save("public\favicon.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp64.Dispose()

    # 2. Favicon 32x32 ICO
    $bmp32 = New-Object System.Drawing.Bitmap(32, 32)
    $g32 = [System.Drawing.Graphics]::FromImage($bmp32)
    $g32.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g32.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g32.DrawImage($src, 0, 0, 32, 32)
    $g32.Dispose()

    $hIcon = $bmp32.GetHicon()
    $icon = [System.Drawing.Icon]::FromHandle($hIcon)
    $fs = New-Object System.IO.FileStream("public\favicon.ico", [System.IO.FileMode]::Create)
    $icon.Save($fs)
    $fs.Close()
    $icon.Dispose()
    $bmp32.Dispose()

    $src.Dispose()
    Write-Host "Created public\favicon.png and public\favicon.ico"
} else {
    Write-Host "File not found: $srcPath"
}
