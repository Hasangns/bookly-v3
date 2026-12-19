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
if not exist ".env" if exist "ekip-anahtarlari.txt" (
  copy /Y "ekip-anahtarlari.txt" ".env" >nul
  echo Ekip Google anahtarlari .env dosyasina yazildi.
)

rem Her acilista paketler kontrol edilir: GitHub'dan yeni paket geldiyse kurulur, yoksa birkac saniyede gecer.
echo [1/3] Uygulama paketleri kontrol ediliyor (ilk seferde birkac dakika surer)...
call npm install --no-audit --no-fund --loglevel=error
echo [2/3] Sunucu paketleri kontrol ediliyor...
pushd bookly-backend
call npm install --no-audit --no-fund --loglevel=error
popd

echo [3/3] Backend ayri pencerede aciliyor: http://localhost:5000
start "Bookly Backend" /D "%~dp0bookly-backend" cmd /k npm start

echo Uygulama aciliyor: http://localhost:8081
start "" http://localhost:8081
call npx expo start --web --clear
pause
