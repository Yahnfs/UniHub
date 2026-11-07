"""
Rotas de autenticação: login (admin/professor/aluno), cadastro de aluno/veterano,
recuperação de senha e endpoint "/auth/me".
"""
import sqlite3
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException

from app.core.auth_deps import get_current_session
from app.core.config import (
    ADMIN_LOGIN,
    ADMIN_PASSWORD,
    MIN_VETERAN_PERIODO,
    PASSWORD_RESET_TTL_MINUTES,
    PROFESSOR_TOKEN_TTL_MINUTES,
)
from app.core.database import get_db
from app.core.security import (
    generate_numeric_code,
    generate_session_token,
    hash_password,
    verify_password,
)
from app.schemas.auth import (
    AdminLogin,
    PasswordResetConfirm,
    PasswordResetRequest,
    ProfessorLogin,
    StudentCreate,
    UserLogin,
    VeteranCreate,
)

router = APIRouter(tags=["auth"])


# ── Login ─────────────────────────────────────────────────────────────────

@router.post("/auth/admin/login")
def admin_login(body: AdminLogin, db: sqlite3.Connection = Depends(get_db)):
    if body.login != ADMIN_LOGIN or body.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    token = generate_session_token()
    db.execute("INSERT INTO sessions (token, user_type) VALUES (?, 'admin')", (token,))
    db.commit()
    return {"token": token, "user_type": "admin", "name": "Admin UniHub", "id": 0}


@router.post("/auth/professor/login")
def professor_login(body: ProfessorLogin, db: sqlite3.Connection = Depends(get_db)):
    prof = db.execute("SELECT * FROM professors WHERE cpf = ?", (body.cpf,)).fetchone()
    if not prof or not verify_password(body.password, prof["password_hash"]):
        raise HTTPException(status_code=401, detail="CPF ou senha inválidos")
    token = generate_session_token()
    db.execute(
        "INSERT INTO sessions (token, user_type, professor_id) VALUES (?, 'professor', ?)",
        (token, prof["id"]),
    )
    db.commit()
    d = dict(prof)
    d["password_hash"] = None
    d["user_type"] = "professor"
    d["token"] = token
    return d


@router.post("/auth/student/login")
def student_login(body: UserLogin, db: sqlite3.Connection = Depends(get_db)):
    user = db.execute("SELECT * FROM users WHERE matricula = ?", (body.matricula,)).fetchone()
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Matrícula ou senha inválidos")
    token = generate_session_token()
    db.execute(
        "INSERT INTO sessions (token, user_type, user_id) VALUES (?, ?, ?)",
        (token, user["role"], user["id"]),
    )
    db.commit()
    d = dict(user)
    d["password_hash"] = None
    d["user_type"] = user["role"]
    d["token"] = token
    return d


@router.post("/auth/logout")
def logout(authorization: Optional[str] = Header(None), db: sqlite3.Connection = Depends(get_db)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        db.execute("DELETE FROM sessions WHERE token = ?", (token,))
        db.commit()
    return {"ok": True}


@router.get("/auth/me")
def me(session: dict = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] == "admin":
        return {"user_type": "admin", "name": "Admin UniHub", "id": 0}

    if session["user_type"] == "professor":
        prof = db.execute("SELECT * FROM professors WHERE id = ?", (session["professor_id"],)).fetchone()
        if not prof:
            raise HTTPException(status_code=404)
        d = dict(prof)
        d["password_hash"] = None
        d["user_type"] = "professor"
        return d

    user = db.execute("SELECT * FROM users WHERE id = ?", (session["user_id"],)).fetchone()
    if not user:
        raise HTTPException(status_code=404)
    d = dict(user)
    d["password_hash"] = None
    d["user_type"] = user["role"]
    return d


# ── Registro ──────────────────────────────────────────────────────────────

@router.post("/register/student", status_code=201)
def register_student(body: StudentCreate, db: sqlite3.Connection = Depends(get_db)):
    prof = db.execute("SELECT id FROM professors WHERE id = ?", (body.professor_id,)).fetchone()
    if not prof:
        raise HTTPException(status_code=400, detail="Professor não encontrado")
    try:
        cur = db.execute(
            """INSERT INTO users
               (name, email, phone, cpf, birth_year, matricula, curso, periodo, professor_id, role, password_hash)
               VALUES (?,?,?,?,?,?,?,?,?,'calouro',?)""",
            (body.name, body.email, body.phone, body.cpf, body.birth_year,
             body.matricula, body.curso, body.periodo, body.professor_id,
             hash_password(body.password)),
        )
        db.commit()
        return {"id": cur.lastrowid, "message": "Conta de aluno criada com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="CPF ou matrícula já cadastrados")


@router.post("/register/veteran", status_code=201)
def register_veteran(body: VeteranCreate, db: sqlite3.Connection = Depends(get_db)):
    if body.periodo < MIN_VETERAN_PERIODO:
        raise HTTPException(
            status_code=400,
            detail=f"Apenas alunos do {MIN_VETERAN_PERIODO}° período ou superior podem criar conta de veterano",
        )

    prof = db.execute("SELECT id FROM professors WHERE id = ?", (body.professor_id,)).fetchone()
    if not prof:
        raise HTTPException(status_code=400, detail="Professor não encontrado")

    tok = db.execute(
        "SELECT * FROM professor_tokens WHERE professor_id = ? ORDER BY created_at DESC LIMIT 1",
        (body.professor_id,),
    ).fetchone()
    if not tok:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")

    created = datetime.fromisoformat(tok["created_at"])
    if datetime.utcnow() - created > timedelta(minutes=PROFESSOR_TOKEN_TTL_MINUTES):
        raise HTTPException(status_code=400, detail="Token expirado. Solicite um novo ao professor")
    if tok["token"] != body.verification_token.upper().strip():
        raise HTTPException(status_code=400, detail="Token de verificação inválido")

    try:
        cur = db.execute(
            """INSERT INTO users
               (name, email, phone, cpf, birth_year, matricula, curso, periodo,
                professor_id, role, verified_by_professor_id, password_hash)
               VALUES (?,?,?,?,?,?,?,?,?,'veterano',?,?)""",
            (body.name, body.email, body.phone, body.cpf, body.birth_year,
             body.matricula, body.curso, body.periodo, body.professor_id,
             body.professor_id, hash_password(body.password)),
        )
        db.commit()
        return {"id": cur.lastrowid, "message": "Conta de veterano criada e verificada!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="CPF ou matrícula já cadastrados")


# ── Recuperação de senha ────────────────────────────────────────────────────

@router.post("/auth/password-reset/request")
def password_reset_request(body: PasswordResetRequest, db: sqlite3.Connection = Depends(get_db)):
    if body.account_type not in ("student", "professor"):
        raise HTTPException(status_code=400, detail="Tipo de conta inválido")

    if body.account_type == "student":
        account = db.execute("SELECT id, name FROM users WHERE matricula = ?", (body.identifier,)).fetchone()
    else:
        account = db.execute("SELECT id, name FROM professors WHERE cpf = ?", (body.identifier,)).fetchone()

    if not account:
        # Não revela quais identificadores existem
        return {"message": "Se a conta existir, um código de verificação foi enviado para o e-mail cadastrado."}

    code = generate_numeric_code(6)
    expires_at = (datetime.utcnow() + timedelta(minutes=PASSWORD_RESET_TTL_MINUTES)).isoformat()
    db.execute(
        "INSERT INTO password_reset_tokens (account_type, account_id, code, expires_at) VALUES (?,?,?,?)",
        (body.account_type, account["id"], code, expires_at),
    )
    db.commit()
    # Não há servidor de e-mail configurado neste ambiente; o código é
    # devolvido na própria resposta para simular o envio por e-mail.
    return {
        "message": "Se a conta existir, um código de verificação foi enviado para o e-mail cadastrado.",
        "demo_code": code,
        "demo_note": "Ambiente de demonstração: em produção este código seria enviado por e-mail.",
    }


@router.post("/auth/password-reset/confirm")
def password_reset_confirm(body: PasswordResetConfirm, db: sqlite3.Connection = Depends(get_db)):
    if body.account_type not in ("student", "professor"):
        raise HTTPException(status_code=400, detail="Tipo de conta inválido")
    if len(body.new_password) < 6:
        raise HTTPException(status_code=400, detail="A senha deve ter ao menos 6 caracteres")

    if body.account_type == "student":
        account = db.execute("SELECT id FROM users WHERE matricula = ?", (body.identifier,)).fetchone()
    else:
        account = db.execute("SELECT id FROM professors WHERE cpf = ?", (body.identifier,)).fetchone()

    if not account:
        raise HTTPException(status_code=400, detail="Código inválido ou expirado")

    token = db.execute(
        """SELECT * FROM password_reset_tokens
           WHERE account_type = ? AND account_id = ? AND code = ? AND used = 0
           ORDER BY created_at DESC LIMIT 1""",
        (body.account_type, account["id"], body.code.strip()),
    ).fetchone()

    if not token:
        raise HTTPException(status_code=400, detail="Código inválido ou expirado")
    if datetime.fromisoformat(token["expires_at"]) < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Código expirado. Solicite um novo")

    table = "users" if body.account_type == "student" else "professors"
    db.execute(f"UPDATE {table} SET password_hash = ? WHERE id = ?", (hash_password(body.new_password), account["id"]))
    db.execute("UPDATE password_reset_tokens SET used = 1 WHERE id = ?", (token["id"],))

    # Invalida sessões existentes dessa conta por segurança
    if body.account_type == "student":
        db.execute("DELETE FROM sessions WHERE user_id = ?", (account["id"],))
    else:
        db.execute("DELETE FROM sessions WHERE professor_id = ?", (account["id"],))
    db.commit()
    return {"message": "Senha redefinida com sucesso! Faça login com sua nova senha."}
