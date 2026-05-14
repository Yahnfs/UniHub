#!/bin/bash
# UniHub – Start Frontend
echo "🚀 Iniciando frontend UniHub..."
cd "$(dirname "$0")/frontend"

if ! command -v node &> /dev/null; then
  echo "❌ Node.js não encontrado. Instale em https://nodejs.org"
  exit 1
fi

echo "📦 Instalando dependências..."
npm install --silent

echo "✅ Frontend rodando em http://localhost:5173"
npm run dev
