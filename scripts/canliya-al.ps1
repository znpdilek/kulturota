# Canlı veritabanını hazırlar. Şifre ekranda görünmez ve dosyaya yazılmaz.
# Kullanım: powershell -ExecutionPolicy Bypass -File scripts\canliya-al.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$python = '.venv\Scripts\python.exe'

Write-Host 'Supabase > Connect > Session pooler bilgilerini girin.'
$env:POSTGRES_HOST = (Read-Host 'Host').Trim()
$env:POSTGRES_USER = (Read-Host 'User').Trim()
$secure = Read-Host 'Veritabani sifresi' -AsSecureString
$env:POSTGRES_PASSWORD = [Net.NetworkCredential]::new('', $secure).Password
$env:POSTGRES_PORT = '5432'
$env:POSTGRES_DB = 'postgres'
$env:PYTHONUTF8 = '1'

try {
    & $python -m scripts.setup_production_db
    if ($LASTEXITCODE -ne 0) { throw 'Kurulum tamamlanamadi; yukaridaki hataya bakin.' }

    & $python -m scripts.generate_jwt_key | Set-Clipboard
    Write-Host ''
    Write-Host 'Veritabani hazir. JWT_PRIVATE_KEY degeri panoya kopyalandi.'
    Write-Host 'Simdi Render > Environment bolumune yapistirin (baska yere kaydetmeyin).'
}
finally {
    Remove-Item Env:POSTGRES_HOST, Env:POSTGRES_USER, Env:POSTGRES_PASSWORD, Env:POSTGRES_PORT, Env:POSTGRES_DB -ErrorAction SilentlyContinue
}
