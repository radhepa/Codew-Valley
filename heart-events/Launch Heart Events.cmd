@echo off
setlocal
title Codew Valley - Ten hearts
cd /d "%~dp0.."
call node_modules\.bin\vite.cmd --port 5192 --open /heart-events/
if errorlevel 1 pause
