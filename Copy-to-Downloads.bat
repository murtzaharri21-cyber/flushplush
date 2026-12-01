@echo off
title Fluff Plush - copy files to Downloads
echo Copying Fluff Plush files to C:\Users\SYS\Downloads\Fluffplush ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Copy-to-Downloads.ps1"
if errorlevel 1 (
  echo.
  echo Something went wrong - see the message above.
) else (
  echo.
  echo All done!
)
echo.
pause
