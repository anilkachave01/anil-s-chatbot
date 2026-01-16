@echo off
echo Stopping any running node processes...
taskkill /F /IM node.exe >nul 2>&1

echo Deleting old session data (auth_info)...
rmdir /s /q auth_info

echo Session Cleared!
echo Starting bot fresh...
call run_bot.bat
