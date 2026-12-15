@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 22 LTS first. & pause & exit /b 1)
if not exist node_modules\mongodb-memory-server-core\package.json (
 call npm install --include=dev --no-audit --no-fund
 if errorlevel 1 goto failed
)
node dev.js
:failed
pause
