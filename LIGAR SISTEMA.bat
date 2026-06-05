@echo off
title ParkSystem - Estacionamento
color 0A
cls

:: Caminho dinamico - funciona em qualquer computador
set BASE=%~dp0
set BASE=%BASE:~0,-1%
set NODE="C:\Program Files\nodejs\node.exe"

echo.
echo  ==========================================
echo   PARKSYSTEM - Gerenciador de Estacionamento
echo  ==========================================
echo.

:: Verificar se Node.js existe
if not exist %NODE% (
  echo  [ERRO] Node.js nao encontrado em C:\Program Files\nodejs\
  echo  Instale o Node.js em: https://nodejs.org
  echo.
  pause
  exit /b 1
)

:: Fechar instancias antigas
taskkill /F /IM node.exe >nul 2>&1
ping -n 3 127.0.0.1 >nul

echo  Iniciando sistema...
%NODE% "%BASE%\launcher.js"
pause
