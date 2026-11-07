"""
Configurações globais da aplicação UniHub.
Centraliza constantes que antes estavam espalhadas pelo código.
"""
import os

# Banco de dados
DB_PATH = os.environ.get("UNIHUB_DB_PATH", "unihub.db")

# CORS
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
]

# Credenciais fixas do Admin (única conta, conforme especificação do projeto)
ADMIN_LOGIN = "UniSales"
ADMIN_PASSWORD = "UniHub2026"

# Senha de segurança exigida para exclusão de contas pelo Admin
ACCOUNT_DELETE_PASSWORD = "DLT_C"

# Tokens de verificação de professor
PROFESSOR_TOKEN_LENGTH = 8
PROFESSOR_TOKEN_TTL_MINUTES = 30

# Período mínimo para se cadastrar como veterano
MIN_VETERAN_PERIODO = 4

# Código de redefinição de senha
PASSWORD_RESET_CODE_LENGTH = 6
PASSWORD_RESET_TTL_MINUTES = 15
