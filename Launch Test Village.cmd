@echo off
setlocal
title Codew Valley

where node.exe >nul 2>&1
if errorlevel 1 (
  echo Codew Valley needs Node.js 22 or newer.
  pause
  exit /b 1
)

node "%~dp0scripts\launch.mjs" showcase
if errorlevel 1 (
  pause
  exit /b 1
)
