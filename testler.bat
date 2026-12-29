@echo off
title Kokunu Bul - Testler
cd /d "%~dp0"
echo Testler calisiyor, bir iki dakika surebilir...
python -m unittest discover -s backend/tests -t . > test_sonucu.txt 2>&1
type test_sonucu.txt
echo.
echo Sonuc test_sonucu.txt dosyasina yazildi.
pause
