@echo off
cd /d "%~dp0"
python version_manager.py
if errorlevel 1 pause
