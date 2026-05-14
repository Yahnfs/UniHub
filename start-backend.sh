#!/bin/bash
# UniHub – Start Backend
echo "🚀 Iniciando backend UniHub..."
cd "$(dirname "$0")/backend"

if ! command -v python3 &> /dev/null; then
  echo "❌ Python3 não encontrado. Instale em https://python.org"
  exit 1
fi

echo "📦 Instalando dependências..."
pip install -r requirements.txt --quiet

echo "✅ Backend rodando em http://localhost:8000"
echo "📄 Docs Swagger: http://localhost:8000/docs"
uvicorn main:app --reload --port 8000
