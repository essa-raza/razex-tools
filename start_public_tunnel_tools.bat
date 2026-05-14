@echo off
title Razex TOOLS Public Tunnel Launcher

set ROOT=D:\Razex Solutions LLC (Codex)\Tools
set VENV=%ROOT%\.venv\Scripts\activate.bat

echo Starting Background Remover Backend on 5050...
start "BG Backend 5050" cmd /k "cd /d "%ROOT%\background-remover\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5050"

echo Starting PDF Compressor Backend on 5052...
start "PDF Backend 5052" cmd /k "cd /d "%ROOT%\pdf-compressor\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5052"

echo Starting PDF Merge Split Backend on 5053...
start "PDF Merge Split Backend 5053" cmd /k "cd /d "%ROOT%\pdf-merge-split\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5053"

echo Starting JPG to PDF Backend on 5054...
start "JPG to PDF Backend 5054" cmd /k "cd /d "%ROOT%\jpg-to-pdf\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5054"

echo Starting Image Converter Backend on 5055...
start "Image Converter Backend 5055" cmd /k "cd /d "%ROOT%\image-converter\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5055"

echo Starting PDF to JPG Backend on 5056...
start "PDF to JPG Backend 5056" cmd /k "cd /d "%ROOT%\pdf-to-jpg\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5056"

echo Starting PDF to Word Backend on 5057...
start "PDF to Word Backend 5057" cmd /k "cd /d "%ROOT%\pdf-to-word\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5057"

timeout /t 5 >nul

echo Starting Background Backend Tunnel...
start "BG Backend Tunnel" cmd /k "npx localtunnel --port 5050"

echo Starting PDF Backend Tunnel...
start "PDF Backend Tunnel" cmd /k "npx localtunnel --port 5052"

echo Starting PDF Merge Backend Tunnel...
start "PDF Merge Backend Tunnel" cmd /k "npx localtunnel --port 5053"

echo Starting JPG to PDF Backend Tunnel...
start "JPG to PDF Backend Tunnel" cmd /k "npx localtunnel --port 5054"

echo Starting Image Converter Backend Tunnel...
start "Image Converter Backend Tunnel" cmd /k "npx localtunnel --port 5055"

echo Starting PDF to JPG Backend Tunnel...
start "PDF to JPG Backend Tunnel" cmd /k "npx localtunnel --port 5056"

echo Starting PDF to Word Backend Tunnel...
start "PDF to Word Backend Tunnel" cmd /k "npx localtunnel --port 5057"

echo.
echo Copy backend tunnel URLs from the seven backend tunnel windows.
echo.
set /p BG_API_URL=Paste Background Backend Tunnel URL here:
set /p PDF_API_URL=Paste PDF Backend Tunnel URL here:
set /p PDF_MERGE_API_URL=Paste PDF Merge Split Backend Tunnel URL here:
set /p JPG_PDF_API_URL=Paste JPG to PDF Backend Tunnel URL here:
set /p IMAGE_CONVERTER_API_URL=Paste Image Converter Backend Tunnel URL here:
set /p PDF_JPG_API_URL=Paste PDF to JPG Backend Tunnel URL here:
set /p PDF_WORD_API_URL=Paste PDF to Word Backend Tunnel URL here:

echo VITE_API_URL=%BG_API_URL%>"%ROOT%\background-remover\frontend\.env"
echo VITE_API_URL=%PDF_API_URL%>"%ROOT%\pdf-compressor\frontend\.env"
echo VITE_API_URL=%PDF_MERGE_API_URL%>"%ROOT%\pdf-merge-split\frontend\.env"
echo VITE_API_URL=%JPG_PDF_API_URL%>"%ROOT%\jpg-to-pdf\frontend\.env"
echo VITE_API_URL=%IMAGE_CONVERTER_API_URL%>"%ROOT%\image-converter\frontend\.env"
echo VITE_API_URL=%PDF_JPG_API_URL%>"%ROOT%\pdf-to-jpg\frontend\.env"
echo VITE_API_URL=%PDF_WORD_API_URL%>"%ROOT%\pdf-to-word\frontend\.env"

echo Starting Background Remover Frontend on 5173...
start "BG Frontend 5173" cmd /k "cd /d "%ROOT%\background-remover\frontend" && npm run dev -- --host 0.0.0.0 --port 5173"

echo Starting PDF Compressor Frontend on 5174...
start "PDF Frontend 5174" cmd /k "cd /d "%ROOT%\pdf-compressor\frontend" && npm run dev -- --host 0.0.0.0 --port 5174"

echo Starting PDF Merge Split Frontend on 5175...
start "PDF Merge Split Frontend 5175" cmd /k "cd /d "%ROOT%\pdf-merge-split\frontend" && npm run dev -- --host 0.0.0.0 --port 5175"

echo Starting JPG to PDF Frontend on 5176...
start "JPG to PDF Frontend 5176" cmd /k "cd /d "%ROOT%\jpg-to-pdf\frontend" && npm run dev -- --host 0.0.0.0 --port 5176"

echo Starting Image Converter Frontend on 5177...
start "Image Converter Frontend 5177" cmd /k "cd /d "%ROOT%\image-converter\frontend" && npm run dev -- --host 0.0.0.0 --port 5177"

echo Starting PDF to JPG Frontend on 5178...
start "PDF to JPG Frontend 5178" cmd /k "cd /d "%ROOT%\pdf-to-jpg\frontend" && npm run dev -- --host 0.0.0.0 --port 5178"

echo Starting PDF to Word Frontend on 5179...
start "PDF to Word Frontend 5179" cmd /k "cd /d "%ROOT%\pdf-to-word\frontend" && npm run dev -- --host 0.0.0.0 --port 5179"

timeout /t 5 >nul

echo Starting Background Frontend Tunnel...
start "BG Frontend Tunnel" cmd /k "npx localtunnel --port 5173"

echo Starting PDF Frontend Tunnel...
start "PDF Frontend Tunnel" cmd /k "npx localtunnel --port 5174"

echo Starting PDF Merge Frontend Tunnel...
start "PDF Merge Frontend Tunnel" cmd /k "npx localtunnel --port 5175"

echo Starting JPG to PDF Frontend Tunnel...
start "JPG to PDF Frontend Tunnel" cmd /k "npx localtunnel --port 5176"

echo Starting Image Converter Frontend Tunnel...
start "Image Converter Frontend Tunnel" cmd /k "npx localtunnel --port 5177"

echo Starting PDF to JPG Frontend Tunnel...
start "PDF to JPG Frontend Tunnel" cmd /k "npx localtunnel --port 5178"

echo Starting PDF to Word Frontend Tunnel...
start "PDF to Word Frontend Tunnel" cmd /k "npx localtunnel --port 5179"

echo.
echo Share ONLY the frontend tunnel URLs with your friend.
pause
