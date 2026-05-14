@echo off
echo Iniciando backend UniHub...
cd /d "%~dp0backend"
pip install -r requirements.txt
echo Backend rodando em http://localhost:8000
uvicorn main:app --reload --port 8000
pause
