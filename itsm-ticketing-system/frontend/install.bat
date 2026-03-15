@echo off
cd /d "%~dp0"
echo Installing dependencies...
npm install
echo.
echo Installation complete!
echo To start the frontend, run: npm start
pause

