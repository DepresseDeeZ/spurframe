@echo off
setlocal
title SPURFRAME Link Studio (Local Desktop Downloader)
set "VENV_DIR=%~dp0.venv"
set "VENV_PYTHON=%VENV_DIR%\Scripts\python.exe"

where py >nul 2>&1
if errorlevel 1 (
  echo Python 3 is required. Install it from https://www.python.org/downloads/windows/
  pause
  exit /b 1
)

if not exist "%VENV_PYTHON%" (
  py -3 -m venv "%VENV_DIR%"
  if errorlevel 1 goto setup_failed
)

if not exist "%VENV_DIR%\.requirements-installed" (
  "%VENV_PYTHON%" -m pip install --disable-pip-version-check -r "%~dp0requirements.txt"
  if errorlevel 1 goto setup_failed
  type nul > "%VENV_DIR%\.requirements-installed"
)

"%VENV_PYTHON%" "%~dp0server.py" --port 4820 --open
if errorlevel 1 goto start_failed
exit /b 0

:setup_failed
echo Link Studio setup failed. Check your internet connection and try again.
pause
exit /b 1

:start_failed
echo Link Studio could not start. Check whether port 4820 is already in use.
pause
exit /b 1
