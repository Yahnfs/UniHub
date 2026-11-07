"""
Rotas de usuários (alunos/veteranos) e professores: consulta de perfis,
atualização de perfil próprio, gestão de professores pelo admin, token de
verificação de veterano, e o novo painel de contas + exclusão de conta.
"""
import sqlite3
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth_deps import (
    get_current_session,
    get_or_create_professor_token,
    require_admin,
    require_professor,
)
from app.core.config import ACCOUNT_DELETE_PASSWORD
from app.core.database import get_db
from app.core.security import generate_alnum_token, hash_password
from app.schemas.users import AccountDelete, ProfessorCreate, UserUpdate

router = APIRouter(tags=["users"])


# ── Gestão de professores (admin) ──────────────────────────────────────────

@router.post("/admin/professors", status_code=201)
def create_professor(body: ProfessorCreate, session: dict = Depends(require_admin), db: sqlite3.Connection = Depends(get_db)):
    try:
        cur = db.execute(
            "INSERT INTO professors (name, cpf, phone, areas, turmas, password_hash) VALUES (?,?,?,?,?,?)",
            (body.name, body.cpf, body.phone, body.areas, body.turmas, hash_password(body.password)),
        )
        db.commit()
        return {"id": cur.lastrowid, "name": body.name, "message": "Professor criado com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")


@router.get("/professors")
def list_professors(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT id, name, areas, turmas FROM professors ORDER BY name").fetchall()
    return [dict(r) for r in rows]


@router.get("/professors/{professor_id}")
def get_professor(professor_id: int, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT id, name, areas, turmas, phone FROM professors WHERE id = ?", (professor_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Professor não encontrado")
    return dict(row)


# ── Token de verificação do professor (para cadastro de veteranos) ─────────

@router.get("/professor/token")
def get_my_token(session: dict = Depends(require_professor), db: sqlite3.Connection = Depends(get_db)):
    tok = get_or_create_professor_token(session["professor_id"], db)
    created = datetime.fromisoformat(tok["created_at"])
    expires_at = created + timedelta(minutes=30)
    remaining = max(0, int((expires_at - datetime.utcnow()).total_seconds()))
    return {"token": tok["token"], "expires_in_seconds": remaining, "created_at": tok["created_at"]}


@router.post("/professor/token/refresh")
def refresh_token(session: dict = Depends(require_professor), db: sqlite3.Connection = Depends(get_db)):
    new_tok = generate_alnum_token(8)
    db.execute(
        "INSERT INTO professor_tokens (professor_id, token, created_at) VALUES (?, ?, ?)",
        (session["professor_id"], new_tok, datetime.utcnow().isoformat()),
    )
    db.commit()
    return {"token": new_tok, "expires_in_seconds": 1800}


# ── Perfil de usuário (aluno/veterano) ─────────────────────────────────────

@router.get("/users/{user_id}")
def get_user(user_id: int, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute(
        """SELECT id, name, matricula, curso, periodo, role, areas, bio, phone,
                  verified_by_professor_id, professor_id, birth_year
           FROM users WHERE id = ?""",
        (user_id,),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return dict(row)


@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserUpdate, session: dict = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] not in ("calouro", "veterano") or session.get("user_id") != user_id:
        raise HTTPException(status_code=403, detail="Sem permissão para editar este perfil")

    updates = {}
    if body.areas is not None:
        updates["areas"] = body.areas
    if body.bio is not None:
        updates["bio"] = body.bio
    if body.phone is not None:
        updates["phone"] = body.phone
    if not updates:
        return {"message": "Nada a atualizar"}

    set_clause = ", ".join(f"{k} = ?" for k in updates)
    db.execute(f"UPDATE users SET {set_clause} WHERE id = ?", (*updates.values(), user_id))
    db.commit()
    return {"message": "Perfil atualizado com sucesso"}


@router.get("/users")
def list_users(role: Optional[str] = None, db: sqlite3.Connection = Depends(get_db)):
    q = "SELECT id, name, matricula, curso, periodo, role, areas, bio, verified_by_professor_id FROM users"
    params = []
    if role:
        q += " WHERE role = ?"
        params.append(role)
    rows = db.execute(q, params).fetchall()
    return [dict(r) for r in rows]


@router.get("/veterans/search")
def search_veterans(q: str = "", db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute(
        """SELECT id, name, matricula, curso, periodo, role, areas, bio, verified_by_professor_id
           FROM users WHERE role = 'veterano' AND (areas LIKE ? OR name LIKE ? OR bio LIKE ?)""",
        (f"%{q}%", f"%{q}%", f"%{q}%"),
    ).fetchall()
    return [dict(r) for r in rows]


# ── Painel administrativo de contas (novo) ─────────────────────────────────

@router.get("/admin/accounts")
def list_all_accounts(session: dict = Depends(require_admin), db: sqlite3.Connection = Depends(get_db)):
    """
    Lista todas as contas da plataforma (alunos, veteranos e professores)
    com os dados exigidos para auditoria pelo Admin: nome completo, e-mail,
    CPF e matrícula (quando aplicável).
    """
    students = db.execute(
        """SELECT id, name, email, cpf, matricula, role, curso, periodo, created_at
           FROM users ORDER BY name"""
    ).fetchall()
    professors = db.execute(
        "SELECT id, name, cpf, areas, turmas, created_at FROM professors ORDER BY name"
    ).fetchall()

    accounts = []
    for s in students:
        d = dict(s)
        d["account_type"] = "professor" if False else d["role"]  # mantém role original (calouro/veterano)
        d["matricula"] = d.get("matricula")
        accounts.append(d)
    for p in professors:
        d = dict(p)
        d["account_type"] = "professor"
        d["role"] = "professor"
        d["matricula"] = None
        d["email"] = None
        accounts.append(d)

    return {"accounts": accounts, "total": len(accounts)}


@router.delete("/admin/accounts/{account_type}/{account_id}")
def delete_account(
    account_type: str,
    account_id: int,
    body: AccountDelete,
    session: dict = Depends(require_admin),
    db: sqlite3.Connection = Depends(get_db),
):
    """
    Exclui permanentemente uma conta (aluno/veterano ou professor).
    Exige a senha de segurança fixa do sistema, independente da senha do Admin.

    Antes de remover o registro principal, é necessário remover (ou
    desvincular) tudo que referencia essa conta via chave estrangeira —
    sessões, inscrições, atividades propostas, dúvidas postadas e, no caso
    de professores, os tokens de verificação e o vínculo de orientação dos
    alunos. Sem isso, o SQLite recusa a exclusão com "FOREIGN KEY constraint
    failed" sempre que a conta tiver qualquer histórico de uso na plataforma.
    """
    if body.security_password != ACCOUNT_DELETE_PASSWORD:
        raise HTTPException(status_code=403, detail="Senha de segurança incorreta")

    if account_type not in ("student", "professor"):
        raise HTTPException(status_code=400, detail="Tipo de conta inválido")

    if account_type == "student":
        row = db.execute("SELECT id FROM users WHERE id = ?", (account_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Conta não encontrada")

        db.execute("DELETE FROM sessions WHERE user_id = ?", (account_id,))
        db.execute("DELETE FROM enrollments WHERE user_id = ?", (account_id,))
        # Inscrições de outras pessoas nas atividades propostas por esta conta
        db.execute(
            "DELETE FROM enrollments WHERE activity_id IN (SELECT id FROM activities WHERE responsible_id = ?)",
            (account_id,),
        )
        db.execute("DELETE FROM activities WHERE responsible_id = ?", (account_id,))
        db.execute("DELETE FROM doubts WHERE author_id = ?", (account_id,))
        db.execute("DELETE FROM mentoring_requests WHERE veteran_id = ? OR freshman_id = ?", (account_id, account_id))
        db.execute("DELETE FROM users WHERE id = ?", (account_id,))
    else:
        row = db.execute("SELECT id FROM professors WHERE id = ?", (account_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Conta não encontrada")

        db.execute("DELETE FROM sessions WHERE professor_id = ?", (account_id,))
        db.execute("DELETE FROM professor_tokens WHERE professor_id = ?", (account_id,))
        # Desvincula (não exclui) alunos orientados por este professor
        db.execute("UPDATE users SET professor_id = NULL WHERE professor_id = ?", (account_id,))
        db.execute("UPDATE users SET verified_by_professor_id = NULL WHERE verified_by_professor_id = ?", (account_id,))
        db.execute("UPDATE activities SET approved_by_professor_id = NULL WHERE approved_by_professor_id = ?", (account_id,))
        db.execute("DELETE FROM professors WHERE id = ?", (account_id,))

    db.commit()
    return {"deleted": True, "account_type": account_type, "id": account_id}
