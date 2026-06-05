@echo off
title ParkSystem - Instalador
color 0B
cls

echo.
echo  ==========================================
echo   PARKSYSTEM - Instalador
echo  ==========================================
echo.

:: Pasta onde este arquivo esta
set BASE=%~dp0
set BASE=%BASE:~0,-1%

:: ── 1. Verificar Node.js ─────────────────────────────────────────────────────
echo  [1/3] Verificando Node.js...
"C:\Program Files\nodejs\node.exe" --version >nul 2>&1
if errorlevel 1 (
  echo.
  echo  [ERRO] Node.js nao encontrado!
  echo.
  echo  Por favor:
  echo  1. Acesse https://nodejs.org
  echo  2. Clique em "LTS" para baixar
  echo  3. Instale normalmente
  echo  4. Rode este instalador novamente
  echo.
  start https://nodejs.org
  pause
  exit /b 1
)
for /f "tokens=*" %%i in ('"C:\Program Files\nodejs\node.exe" --version') do set VER=%%i
echo  [OK] Node.js %VER% encontrado

:: ── 2. Instalar dependencias do Frontend ─────────────────────────────────────
echo.
echo  [2/3] Instalando dependencias do Frontend...
echo  (pode demorar 1-2 minutos na primeira vez)
echo.
cd /d "%BASE%\frontend"
"C:\Program Files\nodejs\npm.cmd" install --ignore-scripts 2>&1
if errorlevel 1 (
  echo  [ERRO] Falha na instalacao. Tente executar como Administrador.
  pause
  exit /b 1
)
echo  [OK] Dependencias instaladas

:: ── 3. Criar atalho na area de trabalho ──────────────────────────────────────
echo.
echo  [3/3] Criando atalho na area de trabalho...
powershell -Command ^
  "$ws = New-Object -ComObject WScript.Shell; ^
   $s = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\ParkSystem.lnk'); ^
   $s.TargetPath = '%BASE%\LIGAR SISTEMA.bat'; ^
   $s.WorkingDirectory = '%BASE%'; ^
   $s.WindowStyle = 1; ^
   $s.IconLocation = '%SystemRoot%\System32\shell32.dll,22'; ^
   $s.Save()"
echo  [OK] Atalho "ParkSystem" criado na area de trabalho

:: ── Concluido ─────────────────────────────────────────────────────────────────
cls
echo.
echo  ==========================================
echo   INSTALACAO CONCLUIDA COM SUCESSO!
echo  ==========================================
echo.
echo   Como usar:
echo.
echo   1. Clique em "ParkSystem" na area de trabalho
echo   2. Aguarde ~15 segundos
echo   3. O navegador vai abrir automaticamente
echo.
echo   Para acessar de celular ou outro PC:
echo   Use o IP da rede - ex: http://192.168.0.X:5173
echo.
echo   IMPORTANTE: Nao feche a janela preta!
echo  ==========================================
echo.
set /p "abrir=Deseja iniciar o sistema agora? (S/N): "
if /i "%abrir%"=="S" (
  start "" "%BASE%\LIGAR SISTEMA.bat"
)
exit /b 0
