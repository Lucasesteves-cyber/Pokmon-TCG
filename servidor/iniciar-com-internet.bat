@echo off
chcp 65001 > nul
title Pokemon TCG - link publico
cd /d "%~dp0"
REM Liga o servidor e cria um link publico (https) para jogar de qualquer lugar.

REM Procura o cloudflared: no PATH ou nas pastas onde o instalador costuma colocar.
set "CF="
for %%P in (cloudflared.exe) do if not "%%~$PATH:P"=="" set "CF=%%~$PATH:P"
if not defined CF if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
if not defined CF if exist "%ProgramFiles%\cloudflared\cloudflared.exe" set "CF=%ProgramFiles%\cloudflared\cloudflared.exe"
if not defined CF if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\cloudflared.exe" set "CF=%LOCALAPPDATA%\Microsoft\WinGet\Links\cloudflared.exe"
if not defined CF (
  for /f "delims=" %%F in ('dir /s /b "%LOCALAPPDATA%\Microsoft\WinGet\Packages\cloudflared.exe" 2^>nul') do if not defined CF set "CF=%%F"
)
if not defined CF (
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
"%CF%" tunnel --url http://localhost:3000
pause
