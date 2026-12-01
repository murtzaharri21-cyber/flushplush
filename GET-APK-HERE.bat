@echo off
title Fluff Plush - APK to Downloads\Flushplush
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0GET-APK-HERE.ps1"
if errorlevel 1 (
  echo.
  echo Something went wrong - see the message above.
  echo Make sure you unzipped the WHOLE project first.
)
echo.
pause
