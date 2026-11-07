"""
Rotas do painel de dúvidas (postadas por calouros, lidas por veteranos)
e de solicitações de mentoria (contato com veteranos).
"""
import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth_deps import get_current_session
from app.core.database import get_db
from app.core.security import generate_doubt_code
from app.schemas.activities import DoubtCreate, MentoringCreate

router = APIRouter(tags=["doubts-mentoring"])


# ── Dúvidas ─────────────────────────────────────────────────────────────────

@router.post("/doubts", status_code=201)
def post_doubt(body: DoubtCreate, session: dict = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] not in ("calouro", "veterano"):
        raise HTTPException(status_code=403, detail="Apenas alunos podem postar dúvidas")

    user_id = session["user_id"]
    cur = db.execute(
        "INSERT INTO doubts (doubt_code, author_id, subject, content) VALUES ('TMP', ?, ?, ?)",
        (user_id, body.subject, body.content),
    )
    doubt_id = cur.lastrowid
    code = generate_doubt_code(doubt_id)
    db.execute("UPDATE doubts SET doubt_code = ? WHERE id = ?", (code, doubt_id))
    db.commit()
    return {"id": doubt_id, "doubt_code": code, "message": "Dúvida postada com sucesso!"}


@router.get("/doubts")
def list_doubts(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute(
        "SELECT id, doubt_code, subject, content, created_at FROM doubts ORDER BY created_at DESC"
    ).fetchall()
    return [dict(r) for r in rows]


# ── Mentoria ────────────────────────────────────────────────────────────────

@router.post("/mentoring-requests", status_code=201)
def create_mentoring_request(body: MentoringCreate, db: sqlite3.Connection = Depends(get_db)):
    cur = db.execute(
        "INSERT INTO mentoring_requests (veteran_id, freshman_id, freshman_name, subject, message) VALUES (?,?,?,?,?)",
        (body.veteran_id, body.freshman_id, body.freshman_name, body.subject, body.message),
    )
    db.commit()
    return {"id": cur.lastrowid, "message": "Solicitação enviada com sucesso!"}
