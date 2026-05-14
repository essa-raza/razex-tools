@echo off
title Razex TOOLS Suite Launcher
setlocal

set ROOT=D:\Razex Solutions LLC (Codex)\Tools
set PYTHON=%ROOT%\.venv\Scripts\python.exe
echo ==================================================
echo Razex Tools Suite
echo ==================================================
echo.

echo Starting Razex Suite Backend on 5060...
start /min "Razex Suite Backend 5060" cmd /k "title Razex Suite Backend 5060 && pushd ""%ROOT%\razex-suite\backend"" && ""%PYTHON%"" -u -m uvicorn app.main:app --host 0.0.0.0 --port 5060 --log-level warning --no-access-log"

echo.
echo Waiting for backend health check...
set BACKEND_READY=0
for /l %%i in (1,1,45) do (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:5060/' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch { exit 1 }"
    if not errorlevel 1 (
        set BACKEND_READY=1
        goto backend_ready
    )
    echo Backend still starting... %%i/45
    timeout /t 1 >nul
)

:backend_ready
if "%BACKEND_READY%"=="1" (
    echo Backend is online.
) else (
    echo Backend did not answer yet. Check the backend window for the error.
)

echo VITE_API_URL=/api>"%ROOT%\razex-suite\frontend\.env"

echo.
echo Starting Razex Suite Frontend on 5180...
start /min "Razex Suite Frontend 5180" cmd /k "title Razex Suite Frontend 5180 && pushd ""%ROOT%\razex-suite\frontend"" && npm run dev -- --host 0.0.0.0 --port 5180"

echo.
echo Razex Tools Suite: http://127.0.0.1:5180
echo Suite API: http://127.0.0.1:5060
echo.
echo Open tool pages from the home page.
pause
