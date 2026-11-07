"""
Ponto de entrada da API UniHub.

Este arquivo agora só faz três coisas: cria o app FastAPI, configura CORS e
inclui os routers de cada domínio. Toda a lógica de negócio foi movida para
app/routers/*, os modelos para app/schemas/*, e a infraestrutura (banco,
segurança, autenticação) para app/core/*.

Estrutura:
    app/
      core/
        config.py       → constantes (caminho do banco, credenciais, TTLs)
        database.py     → conexão SQLite (com correção de WAL/lock)
        schema.py       → criação de tabelas e migrações
        security.py     → hashing de senha e geração de tokens/códigos
        auth_deps.py    → dependências de sessão/autorização (Depends)
      schemas/
        auth.py         → payloads de login/registro/recuperação de senha
        users.py        → payloads de perfil de usuário/professor
        activities.py   → payloads de atividades/inscrições/dúvidas/mentoria
      routers/
        auth.py         → login, registro, "/auth/me", recuperação de senha
        users.py        → perfis, professores, token de verificação, contas (admin)
        activities.py   → propostas, fluxo de aprovação, eventos semanais
        enrollments.py  → inscrições e resumo de horas ACC
        doubts.py       → painel de dúvidas e mentoria
        stats.py        → estatísticas agregadas

Antes, todo esse conteúdo vivia em um único arquivo main.py com ~900 linhas,
misturando esquema de banco, autenticação e regras de negócio de domínios
completamente diferentes — o que dificultava localizar e manter qualquer
funcionalidade específica.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import ALLOWED_ORIGINS
from app.core.schema import init_db
from app.routers import activities, auth, doubts, enrollments, stats, users

app = FastAPI(title="UniHub API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(activities.router)
app.include_router(enrollments.router)
app.include_router(doubts.router)
app.include_router(stats.router)


@app.get("/")
def root():
    return {"message": "UniHub API v3 running"}
