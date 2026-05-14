@echo off
title Kill Razex TOOLS Ports

echo ==================================================
echo Killing Razex TOOLS ports
echo ==================================================
echo.

echo Checking port 5050...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5050') do (
    echo Killing PID %%a on port 5050
    taskkill /PID %%a /F
)

echo Checking port 5052...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5052') do (
    echo Killing PID %%a on port 5052
    taskkill /PID %%a /F
)

echo Checking port 5053...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5053') do (
    echo Killing PID %%a on port 5053
    taskkill /PID %%a /F
)

echo Checking port 5054...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5054') do (
    echo Killing PID %%a on port 5054
    taskkill /PID %%a /F
)

echo Checking port 5055...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5055') do (
    echo Killing PID %%a on port 5055
    taskkill /PID %%a /F
)

echo Checking port 5056...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5056') do (
    echo Killing PID %%a on port 5056
    taskkill /PID %%a /F
)

echo Checking port 5057...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5057') do (
    echo Killing PID %%a on port 5057
    taskkill /PID %%a /F
)

echo Checking port 5060...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5060') do (
    echo Killing PID %%a on port 5060
    taskkill /PID %%a /F
)

echo Checking port 5173...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173') do (
    echo Killing PID %%a on port 5173
    taskkill /PID %%a /F
)

echo Checking port 5174...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5174') do (
    echo Killing PID %%a on port 5174
    taskkill /PID %%a /F
)

echo Checking port 5175...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5175') do (
    echo Killing PID %%a on port 5175
    taskkill /PID %%a /F
)

echo Checking port 5176...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5176') do (
    echo Killing PID %%a on port 5176
    taskkill /PID %%a /F
)

echo Checking port 5177...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5177') do (
    echo Killing PID %%a on port 5177
    taskkill /PID %%a /F
)

echo Checking port 5178...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5178') do (
    echo Killing PID %%a on port 5178
    taskkill /PID %%a /F
)

echo Checking port 5179...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5179') do (
    echo Killing PID %%a on port 5179
    taskkill /PID %%a /F
)

echo Checking port 5180...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5180') do (
    echo Killing PID %%a on port 5180
    taskkill /PID %%a /F
)

echo.
echo Done. Ports cleared.
echo Now run start_local_tools.bat or start_public_tunnel_tools.bat
pause
