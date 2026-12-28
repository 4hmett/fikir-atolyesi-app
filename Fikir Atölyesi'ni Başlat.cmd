@echo off
chcp 65001 >nul
title Fikir Atölyesi
cd /d "%~dp0uygulama"
echo Fikir Atolyesi baslatiliyor... Bu pencere acik kaldigi surece sistem calisir.
start "" cmd /c "timeout /t 6 >nul & start http://127.0.0.1:3000"
if not exist node_modules call npm install
npm run dev
