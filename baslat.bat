@echo off
chcp 65001 >nul
title Bookly
cd /d "%~dp0"
echo ==============================================
echo        Bookly baslatiliyor...
echo ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurun.
  pause
  exit /b 1
)

if not exist ".env" if exist "yerel-anahtarlar.txt" (
  copy /Y "yerel-anahtarlar.txt" ".env" >nul
  echo Google anahtarlari .env dosyasina yazildi.
)

if not exist "node_modules" (
  echo [1/3] Uygulama bagimliliklari kuruluyor, ilk seferde birkac dakika surer...
  call npm install
)
if not exist "bookly-backend\node_modules" (
  echo [2/3] Backend bagimliliklari kuruluyor...
  pushd bookly-backend
  call npm install
  popd
)

echo [3/3] Backend ayri pencerede aciliyor: http://localhost:5000
start "Bookly Backend" /D "%~dp0bookly-backend" cmd /k npm start

echo Uygulama aciliyor: http://localhost:8081
start "" http://localhost:8081
call npx expo start --web --clear
pause
