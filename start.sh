#!/bin/bash
set -e

echo ""
echo " ===================================="
echo "   ParkSystem - Estacionamento"
echo " ===================================="
echo ""

# Instalar dependencias
if [ ! -d "backend/node_modules" ]; then
  echo "[1/2] Instalando dependencias do backend..."
  (cd backend && npm install)
fi

if [ ! -d "frontend/node_modules" ]; then
  echo "[2/2] Instalando dependencias do frontend..."
  (cd frontend && npm install)
fi

# Configurar .env
if [ ! -f "backend/.env" ]; then
  cp backend/.env.example backend/.env
  echo "Arquivo .env criado."
fi

echo ""
echo "Iniciando Backend  (http://localhost:3001)..."
(cd backend && npm run dev) &

sleep 2

echo "Iniciando Frontend (http://localhost:5173)..."
(cd frontend && npm run dev) &

echo ""
echo " Sistema iniciado!"
echo " Acesse: http://localhost:5173"
echo ""
wait
