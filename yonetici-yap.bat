@echo off
title Kokunu Bul - Yonetici
cd /d "%~dp0"
python -m backend.make_admin
timeout /t 15
