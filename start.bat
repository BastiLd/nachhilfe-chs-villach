@echo off
chcp 65001 >nul
title Nachhilfe-Prototyp (offen lassen, solange er laufen soll)
cd /d "%~dp0"

rem Läuft schon etwas auf Port 3000? Dann nur den Browser öffnen.
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if %errorlevel%==0 (
  echo Der Prototyp läuft schon. Öffne http://localhost:3000 ...
  start "" http://localhost:3000
  timeout /t 3 >nul
  exit /b
)

if not exist node_modules (
  echo Pakete fehlen, installiere sie einmalig ...
  call npm install
)

echo.
echo  Nachhilfe-Prototyp startet auf http://localhost:3000
echo  Zum Beenden: dieses Fenster schließen oder stopp.bat doppelklicken.
echo.

rem Browser nach ein paar Sekunden öffnen, wenn der Server bereit ist
start "" /min cmd /c "timeout /t 8 >nul & start http://localhost:3000"

call npm run dev
