@echo off
title Kokunu Bul - Guvenlik testi
cd /d "%~dp0"
echo Guvenlik testi calisiyor...
python -m unittest backend.tests.test_security -v > guvenlik_sonucu.txt 2>&1
type guvenlik_sonucu.txt
echo.
echo Sonuc guvenlik_sonucu.txt dosyasina yazildi. En sonda OK yazmali.
pause
