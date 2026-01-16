@echo off
echo Installing required dependencies (this might take a moment)...
call npm install
if %errorlevel% neq 0 (
    echo Error installing dependencies. Please check your internet connection.
    pause
    exit /b
)

echo Starting Dashboard Server...
echo Open your browser at http://localhost:3000
start http://localhost:3000
call npm start
pause
