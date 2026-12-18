@echo off
cd /d "%~dp0"
call npm test
if errorlevel 1 goto done
node server.cjs
:done
pause
