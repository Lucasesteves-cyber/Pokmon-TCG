@echo off
chcp 65001 > nul
title Servidor Pokemon TCG
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e rode de novo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Instalando o que o servidor precisa ^(so na primeira vez^)...
  call npm install
)
node servidor.js
pause
