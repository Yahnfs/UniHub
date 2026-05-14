@echo off
echo Iniciando frontend UniHub...
cd /d "%~dp0frontend"
npm install
echo Frontend rodando em http://localhost:5173
npm run dev
pause
