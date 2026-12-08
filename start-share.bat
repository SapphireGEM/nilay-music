@echo off
title NILAY Music Server & Share Link
cd /d "%~dp0"
echo Starting NILAY Music production server on http://localhost:3000 ...
start "NILAY Music Server" cmd /k "npm run start"
timeout /t 3 /nobreak >nul
echo Starting Cloudflare public share link...
where cloudflared >nul 2>&1
if %errorlevel%==0 (
  cloudflared tunnel --url http://localhost:3000
) else if exist "C:\Program Files (x86)\cloudflared\cloudflared.exe" (
  "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:3000
) else (
  "C:\Program Files\cloudflared\cloudflared.exe" tunnel --url http://localhost:3000
)
pause
