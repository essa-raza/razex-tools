@echo off
title Razex TOOLS Auto Public Launcher

set ROOT=D:\Razex Solutions LLC (Codex)\Tools
set VENV=%ROOT%\.venv\Scripts\activate.bat

set BG_BACKEND_SUBDOMAIN=razex-bg-api-test
set PDF_BACKEND_SUBDOMAIN=razex-pdf-api-test
set PDF_MERGE_BACKEND_SUBDOMAIN=razex-pdf-merge-api-test
set JPG_PDF_BACKEND_SUBDOMAIN=razex-jpg-pdf-api-test
set IMAGE_CONVERTER_BACKEND_SUBDOMAIN=razex-image-converter-api-test
set PDF_JPG_BACKEND_SUBDOMAIN=razex-pdf-jpg-api-test
set PDF_WORD_BACKEND_SUBDOMAIN=razex-pdf-word-api-test
set BG_FRONTEND_SUBDOMAIN=razex-bg-tool-test
set PDF_FRONTEND_SUBDOMAIN=razex-pdf-tool-test
set PDF_MERGE_FRONTEND_SUBDOMAIN=razex-pdf-merge-tool-test
set JPG_PDF_FRONTEND_SUBDOMAIN=razex-jpg-pdf-tool-test
set IMAGE_CONVERTER_FRONTEND_SUBDOMAIN=razex-image-converter-tool-test
set PDF_JPG_FRONTEND_SUBDOMAIN=razex-pdf-jpg-tool-test
set PDF_WORD_FRONTEND_SUBDOMAIN=razex-pdf-word-tool-test

set BG_API_URL=https://%BG_BACKEND_SUBDOMAIN%.loca.lt
set PDF_API_URL=https://%PDF_BACKEND_SUBDOMAIN%.loca.lt
set PDF_MERGE_API_URL=https://%PDF_MERGE_BACKEND_SUBDOMAIN%.loca.lt
set JPG_PDF_API_URL=https://%JPG_PDF_BACKEND_SUBDOMAIN%.loca.lt
set IMAGE_CONVERTER_API_URL=https://%IMAGE_CONVERTER_BACKEND_SUBDOMAIN%.loca.lt
set PDF_JPG_API_URL=https://%PDF_JPG_BACKEND_SUBDOMAIN%.loca.lt
set PDF_WORD_API_URL=https://%PDF_WORD_BACKEND_SUBDOMAIN%.loca.lt

echo Writing frontend environment files...

echo VITE_API_URL=%BG_API_URL%>"%ROOT%\background-remover\frontend\.env"
echo VITE_API_URL=%PDF_API_URL%>"%ROOT%\pdf-compressor\frontend\.env"
echo VITE_API_URL=%PDF_MERGE_API_URL%>"%ROOT%\pdf-merge-split\frontend\.env"
echo VITE_API_URL=%JPG_PDF_API_URL%>"%ROOT%\jpg-to-pdf\frontend\.env"
echo VITE_API_URL=%IMAGE_CONVERTER_API_URL%>"%ROOT%\image-converter\frontend\.env"
echo VITE_API_URL=%PDF_JPG_API_URL%>"%ROOT%\pdf-to-jpg\frontend\.env"
echo VITE_API_URL=%PDF_WORD_API_URL%>"%ROOT%\pdf-to-word\frontend\.env"

echo Starting Background Remover Backend...
start "BG Backend 5050" cmd /k "cd /d "%ROOT%\background-remover\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5050"

echo Starting PDF Compressor Backend...
start "PDF Backend 5052" cmd /k "cd /d "%ROOT%\pdf-compressor\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5052"

echo Starting PDF Merge Split Backend...
start "PDF Merge Split Backend 5053" cmd /k "cd /d "%ROOT%\pdf-merge-split\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5053"

echo Starting JPG to PDF Backend...
start "JPG to PDF Backend 5054" cmd /k "cd /d "%ROOT%\jpg-to-pdf\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5054"

echo Starting Image Converter Backend...
start "Image Converter Backend 5055" cmd /k "cd /d "%ROOT%\image-converter\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5055"

echo Starting PDF to JPG Backend...
start "PDF to JPG Backend 5056" cmd /k "cd /d "%ROOT%\pdf-to-jpg\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5056"

echo Starting PDF to Word Backend...
start "PDF to Word Backend 5057" cmd /k "cd /d "%ROOT%\pdf-to-word\backend" && call "%VENV%" && python -m uvicorn app.main:app --host 0.0.0.0 --port 5057"

timeout /t 5 >nul

echo Starting Background Backend Tunnel...
start "BG Backend Tunnel" cmd /k "npx localtunnel --port 5050 --subdomain %BG_BACKEND_SUBDOMAIN%"

echo Starting PDF Backend Tunnel...
start "PDF Backend Tunnel" cmd /k "npx localtunnel --port 5052 --subdomain %PDF_BACKEND_SUBDOMAIN%"

echo Starting PDF Merge Backend Tunnel...
start "PDF Merge Backend Tunnel" cmd /k "npx localtunnel --port 5053 --subdomain %PDF_MERGE_BACKEND_SUBDOMAIN%"

echo Starting JPG to PDF Backend Tunnel...
start "JPG to PDF Backend Tunnel" cmd /k "npx localtunnel --port 5054 --subdomain %JPG_PDF_BACKEND_SUBDOMAIN%"

echo Starting Image Converter Backend Tunnel...
start "Image Converter Backend Tunnel" cmd /k "npx localtunnel --port 5055 --subdomain %IMAGE_CONVERTER_BACKEND_SUBDOMAIN%"

echo Starting PDF to JPG Backend Tunnel...
start "PDF to JPG Backend Tunnel" cmd /k "npx localtunnel --port 5056 --subdomain %PDF_JPG_BACKEND_SUBDOMAIN%"

echo Starting PDF to Word Backend Tunnel...
start "PDF to Word Backend Tunnel" cmd /k "npx localtunnel --port 5057 --subdomain %PDF_WORD_BACKEND_SUBDOMAIN%"

timeout /t 5 >nul

echo Starting Background Remover Frontend...
start "BG Frontend 5173" cmd /k "cd /d "%ROOT%\background-remover\frontend" && npm run dev -- --host 0.0.0.0 --port 5173"

echo Starting PDF Compressor Frontend...
start "PDF Frontend 5174" cmd /k "cd /d "%ROOT%\pdf-compressor\frontend" && npm run dev -- --host 0.0.0.0 --port 5174"

echo Starting PDF Merge Split Frontend...
start "PDF Merge Split Frontend 5175" cmd /k "cd /d "%ROOT%\pdf-merge-split\frontend" && npm run dev -- --host 0.0.0.0 --port 5175"

echo Starting JPG to PDF Frontend...
start "JPG to PDF Frontend 5176" cmd /k "cd /d "%ROOT%\jpg-to-pdf\frontend" && npm run dev -- --host 0.0.0.0 --port 5176"

echo Starting Image Converter Frontend...
start "Image Converter Frontend 5177" cmd /k "cd /d "%ROOT%\image-converter\frontend" && npm run dev -- --host 0.0.0.0 --port 5177"

echo Starting PDF to JPG Frontend...
start "PDF to JPG Frontend 5178" cmd /k "cd /d "%ROOT%\pdf-to-jpg\frontend" && npm run dev -- --host 0.0.0.0 --port 5178"

echo Starting PDF to Word Frontend...
start "PDF to Word Frontend 5179" cmd /k "cd /d "%ROOT%\pdf-to-word\frontend" && npm run dev -- --host 0.0.0.0 --port 5179"

timeout /t 5 >nul

echo Starting Background Frontend Tunnel...
start "BG Frontend Tunnel" cmd /k "npx localtunnel --port 5173 --subdomain %BG_FRONTEND_SUBDOMAIN%"

echo Starting PDF Frontend Tunnel...
start "PDF Frontend Tunnel" cmd /k "npx localtunnel --port 5174 --subdomain %PDF_FRONTEND_SUBDOMAIN%"

echo Starting PDF Merge Frontend Tunnel...
start "PDF Merge Frontend Tunnel" cmd /k "npx localtunnel --port 5175 --subdomain %PDF_MERGE_FRONTEND_SUBDOMAIN%"

echo Starting JPG to PDF Frontend Tunnel...
start "JPG to PDF Frontend Tunnel" cmd /k "npx localtunnel --port 5176 --subdomain %JPG_PDF_FRONTEND_SUBDOMAIN%"

echo Starting Image Converter Frontend Tunnel...
start "Image Converter Frontend Tunnel" cmd /k "npx localtunnel --port 5177 --subdomain %IMAGE_CONVERTER_FRONTEND_SUBDOMAIN%"

echo Starting PDF to JPG Frontend Tunnel...
start "PDF to JPG Frontend Tunnel" cmd /k "npx localtunnel --port 5178 --subdomain %PDF_JPG_FRONTEND_SUBDOMAIN%"

echo Starting PDF to Word Frontend Tunnel...
start "PDF to Word Frontend Tunnel" cmd /k "npx localtunnel --port 5179 --subdomain %PDF_WORD_FRONTEND_SUBDOMAIN%"

echo.
echo ==================================================
echo SHARE THESE LINKS
echo ==================================================
echo Background Remover:
echo https://%BG_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo PDF Compressor:
echo https://%PDF_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo PDF Merge Split:
echo https://%PDF_MERGE_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo JPG to PDF:
echo https://%JPG_PDF_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo Image Converter:
echo https://%IMAGE_CONVERTER_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo PDF to JPG:
echo https://%PDF_JPG_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo PDF to Word:
echo https://%PDF_WORD_FRONTEND_SUBDOMAIN%.loca.lt
echo.
echo Backend links are already added automatically to .env
echo Keep all windows open while testing.
echo ==================================================
pause
