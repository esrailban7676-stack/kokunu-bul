@echo off
title Kokunu Bul - Fotograflar
cd /d "%~dp0"
python -m backend.fetch_photos --ham
echo Bitti.
timeout /t 5 >nul
