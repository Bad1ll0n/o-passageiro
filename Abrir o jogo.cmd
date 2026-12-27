@echo off
chcp 65001 >nul
title O Passageiro
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta instalar o Node.js: https://nodejs.org & pause & exit /b 1)
start "" http://localhost:4173
node servidor.js
pause
