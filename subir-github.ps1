$git = "C:\Program Files\Git\cmd\git.exe"
Set-Location "c:\Users\Administrador\Desktop\proyecto web"
Write-Host ""
Write-Host "  Subiendo la invitacion a GitHub..." -ForegroundColor Yellow
Write-Host ""
if (-not (Test-Path ".git")) { Write-Host "ERROR: no se encontro el repo local." -ForegroundColor Red; Read-Host "Enter para cerrar"; exit 1 }
& $git remote set-url origin "https://github.com/lisanturismo-maker/boda-alexa-agustin.git" 2>$null
& $git push -u origin main
if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "LISTO: archivos subidos a GitHub." -ForegroundColor Green
  Write-Host "Se abre la pagina de Settings > Pages..." -ForegroundColor Cyan
  Start-Process "https://github.com/lisanturismo-maker/boda-alexa-agustin/settings/pages"
} else {
  Write-Host ""
  Write-Host "No se pudo subir. Verifica que el repo exista y sea publico." -ForegroundColor Red
}
Write-Host ""
Read-Host "Presiona Enter para cerrar"
