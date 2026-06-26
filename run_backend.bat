@echo off
setlocal enabledelayedexpansion

echo ==========================================
echo Starting TalentFlow-AI Backend Setup
echo ==========================================

:: Find Python executable
set "PYTHON_EXE="

:: 1. Check if python is available in PATH and works
python --version >nul 2>&1
if %errorlevel% equ 0 (
    set "PYTHON_EXE=python"
    goto :found_python
)

:: 2. Check if py launcher is available and works
py -3.14 --version >nul 2>&1
if %errorlevel% equ 0 (
    set "PYTHON_EXE=py -3.14"
    goto :found_python
)

py --version >nul 2>&1
if %errorlevel% equ 0 (
    set "PYTHON_EXE=py"
    goto :found_python
)

:: 3. Check common installation paths for Python 3.14
set "COMMON_PATHS="
set "COMMON_PATHS=!COMMON_PATHS!;C:\Python314\python.exe"
set "COMMON_PATHS=!COMMON_PATHS!;%LocalAppData%\Programs\Python\Python314\python.exe"
set "COMMON_PATHS=!COMMON_PATHS!;%ProgramFiles%\Python314\python.exe"
set "COMMON_PATHS=!COMMON_PATHS!;C:\Python3143\python.exe"

for %%P in (!COMMON_PATHS!) do (
    if exist "%%P" (
        set "PYTHON_EXE=%%P"
        goto :found_python
    )
)

:: 4. Fallback: Search for any python.exe under %LocalAppData%\Programs\Python or C:\Program Files
if exist "%LocalAppData%\Programs\Python" (
    for /d %%D in ("%LocalAppData%\Programs\Python\Python*") do (
        if exist "%%D\python.exe" (
            set "PYTHON_EXE=%%D\python.exe"
            goto :found_python
        )
    )
)

if exist "%ProgramFiles%\Python" (
    for /d %%D in ("%ProgramFiles%\Python\Python*") do (
        if exist "%%D\python.exe" (
            set "PYTHON_EXE=%%D\python.exe"
            goto :found_python
        )
    )
)

:found_python
if "!PYTHON_EXE!"=="" (
    echo [ERROR] Python was not found on your system.
    echo Please ensure Python is installed and either added to PATH or installed in default directories.
    echo.
    pause
    exit /b 1
)

echo Using Python: !PYTHON_EXE!
!PYTHON_EXE! --version

:: Recreate venv to fix broken absolute path pointers (e.g. spaces in "FLOW 2")
echo.
echo Recreating the virtual environment (venv)...
if exist venv (
    echo Cleaning up existing broken venv...
    rmdir /s /q venv
)

!PYTHON_EXE! -m venv venv
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create the virtual environment.
    pause
    exit /b 1
)

:: Install dependencies
echo.
echo Installing backend dependencies...
venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install dependencies.
    pause
    exit /b 1
)

:: Start the FastAPI server
echo.
echo Starting the FastAPI backend server...
cd backend
..\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
if %errorlevel% neq 0 (
    echo [ERROR] Failed to start the backend server.
)
pause
