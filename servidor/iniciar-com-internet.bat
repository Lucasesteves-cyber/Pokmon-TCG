@echo off
chcp 65001 > nul
title Pokemon TCG - link publico
cd /d "%~dp0"
REM Liga o servidor e cria um link publico (https) para jogar de qualquer lugar.
where cloudflared >nul 2>nul
if errorlevel 1 (
  echo Instalando o cloudflared ^(so na primeira vez^)...
  winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements
  echo.
  echo Pronto. Feche esta janela e abra este arquivo de novo.
  pause
  exit /b
)
start "Servidor Pokemon TCG" cmd /c iniciar-servidor.bat
timeout /t 4 > nul
echo.
echo Procure abaixo uma linha com https://....trycloudflare.com
echo Esse e o link para abrir o jogo de qualquer lugar. Ele muda cada vez que voce liga.
echo.
cloudflared tunnel --url http://localhost:3000
pause
