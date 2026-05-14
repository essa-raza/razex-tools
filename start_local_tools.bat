@echo off
title Razex TOOLS Local Launcher

set ROOT=D:\Razex Solutions LLC (Codex)\Tools
set VENV=%ROOT%\.venv\Scripts\activate.bat

echo Starting Background Remover Backend...
start "BG Backend 5050" cmd /k "cd /d "%ROOT%\background-remover\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5050"

echo Starting PDF Compressor Backend...
start "PDF Backend 5052" cmd /k "cd /d "%ROOT%\pdf-compressor\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5052"

echo Starting PDF Merge Split Backend...
start "PDF Merge Split Backend 5053" cmd /k "cd /d "%ROOT%\pdf-merge-split\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5053"

echo Starting JPG to PDF Backend...
start "JPG to PDF Backend 5054" cmd /k "cd /d "%ROOT%\jpg-to-pdf\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5054"

echo Starting Image Converter Backend...
start "Image Converter Backend 5055" cmd /k "cd /d "%ROOT%\image-converter\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5055"

echo Starting PDF to JPG Backend...
start "PDF to JPG Backend 5056" cmd /k "cd /d "%ROOT%\pdf-to-jpg\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5056"

echo Starting PDF to Word Backend...
start "PDF to Word Backend 5057" cmd /k "cd /d "%ROOT%\pdf-to-word\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 127.0.0.1 --port 5057"

timeout /t 3 >nul

echo VITE_API_URL=http://127.0.0.1:5050>"%ROOT%\background-remover\frontend\.env"
echo VITE_API_URL=http://127.0.0.1:5052>"%ROOT%\pdf-compressor\frontend\.env"
echo VITE_API_URL=http://127.0.0.1:5053>"%ROOT%\pdf-merge-split\frontend\.env"
echo VITE_API_URL=http://127.0.0.1:5054>"%ROOT%\jpg-to-pdf\frontend\.env"
echo VITE_API_URL=http://127.0.0.1:5055>"%ROOT%\image-converter\frontend\.env"
echo VITE_API_URL=http://127.0.0.1:5056>"%ROOT%\pdf-to-jpg\frontend\.env"
echo VITE_API_URL=http://127.0.0.1:5057>"%ROOT%\pdf-to-word\frontend\.env"

echo Starting Background Remover Frontend...
start "BG Frontend 5173" cmd /k "cd /d "%ROOT%\background-remover\frontend" && npm run dev -- --host 127.0.0.1 --port 5173"

echo Starting PDF Compressor Frontend...
start "PDF Frontend 5174" cmd /k "cd /d "%ROOT%\pdf-compressor\frontend" && npm run dev -- --host 127.0.0.1 --port 5174"

echo Starting PDF Merge Split Frontend...
start "PDF Merge Split Frontend 5175" cmd /k "cd /d "%ROOT%\pdf-merge-split\frontend" && npm run dev -- --host 127.0.0.1 --port 5175"

echo Starting JPG to PDF Frontend...
start "JPG to PDF Frontend 5176" cmd /k "cd /d "%ROOT%\jpg-to-pdf\frontend" && npm run dev -- --host 127.0.0.1 --port 5176"

echo Starting Image Converter Frontend...
start "Image Converter Frontend 5177" cmd /k "cd /d "%ROOT%\image-converter\frontend" && npm run dev -- --host 127.0.0.1 --port 5177"

echo Starting PDF to JPG Frontend...
start "PDF to JPG Frontend 5178" cmd /k "cd /d "%ROOT%\pdf-to-jpg\frontend" && npm run dev -- --host 127.0.0.1 --port 5178"

echo Starting PDF to Word Frontend...
start "PDF to Word Frontend 5179" cmd /k "cd /d "%ROOT%\pdf-to-word\frontend" && npm run dev -- --host 127.0.0.1 --port 5179"

echo.
echo Background Remover: http://127.0.0.1:5173
echo PDF Compressor: http://127.0.0.1:5174
echo PDF Merge Split: http://127.0.0.1:5175
echo JPG to PDF: http://127.0.0.1:5176
echo Image Converter: http://127.0.0.1:5177
echo PDF to JPG: http://127.0.0.1:5178
echo PDF to Word: http://127.0.0.1:5179
pause
