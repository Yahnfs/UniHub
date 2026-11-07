"""
Dependências de autenticação/autorização usadas pelas rotas via Depends().

Mantemos aqui apenas a lógica de "quem está logado e o que pode fazer" —
separada das rotas de auth (login/registro), que ficam em
app/routers/auth.py, e separada das regras de negócio de cada domínio.
"""
import sqlite3
from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, Header, HTTPException

from app.core.config import PROFESSOR_TOKEN_TTL_MINUTES
from app.core.database import get_db
from app.core.security import generate_alnum_token


def get_current_session(
    authorization: Optional[str] = Header(None),
    db: sqlite3.Connection = Depends(get_db),
) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Não autenticado")
    token = authorization.split(" ", 1)[1]
    session = db.execute("SELECT * FROM sessions WHERE token = ?", (token,)).fetchone()
    if not session:
        raise HTTPException(status_code=401, detail="Sessão inválida")
    return dict(session)


def require_admin(session: dict = Depends(get_current_session)) -> dict:
    if session["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    return session


def require_professor(session: dict = Depends(get_current_session)) -> dict:
    if session["user_type"] != "professor":
        raise HTTPException(status_code=403, detail="Apenas professores")
    return session


def require_user(session: dict = Depends(get_current_session)) -> dict:
    if session["user_type"] not in ("calouro", "veterano", "admin"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    return session


def require_veteran_or_admin(session: dict = Depends(get_current_session)) -> dict:
    if session["user_type"] not in ("veterano", "admin"):
        raise HTTPException(status_code=403, detail="Apenas veteranos ou administradores")
    return session


def get_or_create_professor_token(professor_id: int, db: sqlite3.Connection) -> dict:
    """Retorna o token vigente do professor, gerando um novo se o atual tiver expirado."""
    row = db.execute(
        "SELECT * FROM professor_tokens WHERE professor_id = ? ORDER BY created_at DESC LIMIT 1",
        (professor_id,),
    ).fetchone()
    if row:
        created = datetime.fromisoformat(row["created_at"])
        if datetime.utcnow() - created < timedelta(minutes=PROFESSOR_TOKEN_TTL_MINUTES):
            return dict(row)

    token = generate_alnum_token(8)
    db.execute(
        "INSERT INTO professor_tokens (professor_id, token, created_at) VALUES (?, ?, ?)",
        (professor_id, token, datetime.utcnow().isoformat()),
    )
    db.commit()
    row = db.execute(
        "SELECT * FROM professor_tokens WHERE professor_id = ? ORDER BY created_at DESC LIMIT 1",
        (professor_id,),
    ).fetchone()
    return dict(row)
