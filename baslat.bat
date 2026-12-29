@echo off
title Kokunu Bul
cd /d "%~dp0"
echo Kokunu Bul baslatiliyor. Bu pencereyi kapatma, kapatirsan site durur.
python -m backend.fetch_photos
start "" /b cmd /c "timeout /t 6 /nobreak >nul & start http://127.0.0.1:8000/?yeni=1"
python -m uvicorn backend.app:app --no-server-header --reload --reload-dir backend --timeout-graceful-shutdown 3
echo.
echo Sunucu durdu. Yukarida hata varsa fotografini cek.
pause
