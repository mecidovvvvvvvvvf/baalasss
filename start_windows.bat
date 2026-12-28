@echo off
cd /d "%~dp0"
title Nurcan — Xatire Evi
echo ===================================================
echo   NURCAN — 3D Xatire Evi
echo   Server basladilir: http://localhost:8080
echo   Bu pencere oyun muddetinde aciq qalmalidir.
echo ===================================================
where py >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080"
  py -m http.server 8080
  goto end
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080"
  python -m http.server 8080
  goto end
)
where npx >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 >nul & start http://localhost:8080"
  npx --yes http-server -p 8080 -c-1
  goto end
)
echo [XETA] Python ve ya Node.js tapilmadi.
echo Zehmet olmasa https://www.python.org/downloads/ unvanindan Python qurasdirin.
pause
:end
