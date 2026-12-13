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
REM Volta aqui a cada reinicio: assim fechar e ligar de novo ja atualiza.
:ligar
REM Se o projeto foi baixado com git clone, pega a versao mais nova do GitHub antes de ligar.
if exist "..\.git" (
  where git >nul 2>nul
  if not errorlevel 1 (
    echo Procurando atualizacoes no GitHub...
    git -C .. pull --ff-only
    echo.
  )
)
if not exist node_modules (
  echo Instalando o que o servidor precisa ^(so na primeira vez^)...
  call npm install
)
node servidor.js
echo.
echo O servidor parou. Aperte uma tecla para atualizar e ligar de novo, ou feche esta janela.
pause > nul
goto ligar
