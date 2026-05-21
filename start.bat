@echo off
title ParkSystem - Estacionamento
color 0A
echo.
echo  ============================================
echo    🚗  ParkSystem - Gerenciador de Estacionamento
echo  ============================================
echo.

:: Localizar Node.js
set "NODE_EXE="
for %%p in (
  "C:\Program Files\nodejs\node.exe"
  "C:\Program Files (x86)\nodejs\node.exe"
) do (
  if exist %%p set "NODE_EXE=%%~p"
)
if "%NODE_EXE%"=="" (
  echo [ERRO] Node.js nao encontrado. Instale em https://nodejs.org
  pause & exit /b 1
)
echo [OK] Node.js encontrado: %NODE_EXE%

:: Navegar para a pasta do projeto
cd /d "%~dp0"

:: Copiar .env se nao existir
if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo [OK] Arquivo .env criado
)

:: Instalar dependencias do backend se necessario
if not exist "backend\node_modules" (
  echo.
  echo Instalando dependencias do backend (aguarde)...
  cd backend && "%NODE_EXE%" "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" install && cd ..
)

:: Instalar dependencias do frontend se necessario
if not exist "frontend\node_modules" (
  echo.
  echo Instalando dependencias do frontend (aguarde)...
  cd frontend && "%NODE_EXE%" "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" install --ignore-scripts && cd ..
)

echo.
echo Iniciando Backend  (http://localhost:3001) ...
start "ParkSystem - Backend"  "%NODE_EXE%" "backend\src\app.js"

timeout /t 2 /nobreak >nul

echo Iniciando Frontend (http://localhost:5173) ...
start "ParkSystem - Frontend" "%NODE_EXE%" "frontend\node_modules\vite\bin\vite.js" --config "frontend\vite.config.js" --root "frontend"

timeout /t 4 /nobreak >nul

echo.
echo  ============================================
echo   ✅  Sistema iniciado com sucesso!
echo   👉  Acesse: http://localhost:5173
echo  ============================================
echo.
start http://localhost:5173
pause
