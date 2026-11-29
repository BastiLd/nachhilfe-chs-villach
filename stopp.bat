@echo off
chcp 65001 >nul
title Nachhilfe-Prototyp stoppen

set gefunden=0
rem Sprachunabhängig (deutsches Windows zeigt "ABHÖREN" statt "LISTENING")
for /f %%p in ('powershell -NoProfile -Command "(Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue).OwningProcess | Sort-Object -Unique"') do (
  taskkill /PID %%p /T /F >nul 2>&1
  set gefunden=1
)

if %gefunden%==1 (
  echo Prototyp auf Port 3000 gestoppt.
) else (
  echo Auf Port 3000 lief nichts.
)
timeout /t 3 >nul
