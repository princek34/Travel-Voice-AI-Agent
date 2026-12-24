@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo Starting Voyager AI (FastAPI Backend + React Frontend)
echo ========================================================

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

set "PYTHON_EXE=%ROOT_DIR%\.venv\Scripts\python.exe"
if not exist "%PYTHON_EXE%" set "PYTHON_EXE=%ROOT_DIR%\backend\.venv\Scripts\python.exe"
if not exist "%PYTHON_EXE%" (
    echo [ERROR] Virtual environment .venv not found!
    echo Run these commands from the project root first:
    echo   python -m venv .venv
    echo   .venv\Scripts\python.exe -m pip install -r backend\requirements.txt
    pause
    exit /b 1
)

set "PYTHONPATH=%ROOT_DIR%"

echo Using Python: %PYTHON_EXE%
echo Starting FastAPI Backend from %ROOT_DIR% ...
start "Voyager AI Backend" /D "%ROOT_DIR%" cmd /k ""%PYTHON_EXE%" -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000"

echo Starting React Frontend...
start "Voyager AI Frontend" /D "%ROOT_DIR%\frontend" cmd /k "npm run dev"

echo.
echo Both servers are launching!
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:8000/docs
echo ========================================================
