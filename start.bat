@echo off
title FollowUp Tracker
cd /d "%~dp0"
if not exist server.js (
  echo Is folder mein app nahi hai: %~dp0
  echo Ye file app ke folder mein hi rakhiye. Desktop pe chahiye to iska Shortcut banaiye, copy nahi.
  pause
  exit /b 1
)
set "APP_PORT=%PORT%"
if not defined APP_PORT if exist .env for /f "tokens=1,* delims==" %%a in ('findstr /b "PORT=" .env') do set "APP_PORT=%%b"
if not defined APP_PORT set "APP_PORT=3000"
set "APP_URL=http://localhost:%APP_PORT%"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nahi mila. https://nodejs.org se install karke dobara try kariye.
  pause
  exit /b 1
)

rem 0 = app already running, 2 = another program uses the port, 1 = free
powershell -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try{$c.Connect('localhost',%APP_PORT%)}catch{exit 1}; try{if((Invoke-WebRequest '%APP_URL%/app.js' -UseBasicParsing -TimeoutSec 5).Content -match 'api/ai/chat'){exit 0}}catch{}; exit 2"
if errorlevel 2 (
  echo Port %APP_PORT% koi aur program use kar raha hai, isliye app chalu nahi hua.
  pause
  exit /b 1
)
if not errorlevel 1 (
  echo App pehle se chal raha hai. Browser khol rahe hain: %APP_URL%
  start "" "%APP_URL%"
  pause
  exit /b 0
)

echo Starting FollowUp Tracker... Is window ko band mat kariye, warna app band ho jayega.
rem open the browser only once the server is ready
start "" /b powershell -NoProfile -Command "foreach($i in 1..60){try{(New-Object Net.Sockets.TcpClient).Connect('localhost',%APP_PORT%); Start-Process '%APP_URL%'; break}catch{Start-Sleep -Milliseconds 500}}"
node server.js
echo.
echo Server band ho gaya. Upar error likha ho to uska photo le lijiye.
pause
