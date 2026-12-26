@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js LTS kurulumu gerekli. & pause & exit /b 1)
where npm >nul 2>nul || (echo npm bulunamadi. & pause & exit /b 1)
echo Bu kurulum Playwright ve Chromium'u bu klasor icin indirir.
echo GBS oturumu acmaz ve dosya aktarmaz.
set /p CONFIRM=Devam etmek icin EVET yazin:
if /i not "%CONFIRM%"=="EVET" exit /b 0
call npm install --no-save --no-package-lock playwright
if errorlevel 1 (echo Playwright kurulumu basarisiz. & pause & exit /b 1)
call npx --no-install playwright install chromium
if errorlevel 1 (echo Chromium kurulumu basarisiz. & pause & exit /b 1)
echo Kurulum tamamlandi. Kilavuzu okuyun, paket ve esleme dosyasini hazirlayin.
pause
