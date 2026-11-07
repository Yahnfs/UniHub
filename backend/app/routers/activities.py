"""
Rotas de atividades: criação de propostas (veterano), avaliação pelo
professor, aprovação final pelo admin (com geração automática de código),
eventos semanais fixos e consulta/listagem de atividades.
"""
import sqlite3
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth_deps import require_admin, require_professor, require_veteran_or_admin
from app.core.database import get_db
from app.core.security import generate_activity_code, generate_weekly_code
from app.schemas.activities import ActivityCreate, ActivityReview, WeeklyActivityCreate

router = APIRouter(tags=["activities"])


# ── Consulta ────────────────────────────────────────────────────────────────

@router.get("/activities")
def list_activities(
    status: Optional[str] = None,
    search: Optional[str] = None,
    is_weekly: Optional[int] = None,
    history: Optional[bool] = None,
    db: sqlite3.Connection = Depends(get_db),
):
    q = """SELECT a.*, (SELECT COUNT(*) FROM enrollments e WHERE e.activity_id = a.id) as enrolled_count
           FROM activities a WHERE 1=1"""
    params = []
    if status:
        q += " AND a.status = ?"
        params.append(status)
    if is_weekly is not None:
        q += " AND a.is_weekly = ?"
        params.append(is_weekly)
    if history:
        today = datetime.utcnow().strftime("%Y-%m-%d")
        q += " AND a.is_weekly = 0 AND a.date < ?"
        params.append(today)
    if search:
        q += " AND (a.title LIKE ? OR a.description LIKE ?)"
        params += [f"%{search}%", f"%{search}%"]
    q += " ORDER BY a.is_weekly DESC, a.date ASC"
    rows = db.execute(q, params).fetchall()
    return [dict(r) for r in rows]


@router.get("/activities/{activity_id}")
def get_activity(activity_id: int, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute(
        """SELECT a.*, (SELECT COUNT(*) FROM enrollments e WHERE e.activity_id = a.id) as enrolled_count
           FROM activities a WHERE a.id = ?""",
        (activity_id,),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Atividade não encontrada")
    return dict(row)


# ── Criação ───────────────────────────────────────────────────────────────

@router.post("/activities", status_code=201)
def create_activity(act: ActivityCreate, session: dict = Depends(require_veteran_or_admin), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] == "admin":
        responsible_id = None
        responsible_name = "Admin UniHub"
    else:
        user = db.execute("SELECT * FROM users WHERE id = ?", (session["user_id"],)).fetchone()
        responsible_id = user["id"]
        responsible_name = user["name"]

    cur = db.execute(
        """INSERT INTO activities
           (title, description, date, time_start, time_end, location, responsible_id,
            responsible_name, acc_hours, original_acc_hours, max_slots, linked_doubt_ids,
            status, is_weekly)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0)""",
        (act.title, act.description, act.date, act.time_start, act.time_end, act.location,
         responsible_id, responsible_name, act.acc_hours, act.acc_hours, act.max_slots,
         act.linked_doubt_ids, "pending_professor"),
    )
    db.commit()
    return {"id": cur.lastrowid, "message": "Atividade criada e aguardando avaliação do professor"}


@router.post("/activities/weekly", status_code=201)
def create_weekly_activity(act: WeeklyActivityCreate, session: dict = Depends(require_admin), db: sqlite3.Connection = Depends(get_db)):
    # Eventos semanais são criados pelo sistema/Admin e não têm um aluno
    # responsável — responsible_id é NULL (e não 0, que violaria a foreign
    # key para users(id), já que não existe usuário com id 0).
    cur = db.execute(
        """INSERT INTO activities
           (title, description, date, time_start, time_end, location, responsible_id,
            responsible_name, acc_hours, original_acc_hours, max_slots, status, is_weekly,
            weekday, approved_by_admin)
           VALUES (?,?,?,?,?,?,NULL,?,?,?,?,?,1,?,1)""",
        (act.title, act.description, "", act.time_start, act.time_end, act.location,
         "Admin UniHub", act.acc_hours, act.acc_hours, act.max_slots, "approved", act.weekday),
    )
    activity_id = cur.lastrowid
    code = generate_weekly_code(activity_id)
    db.execute("UPDATE activities SET activity_code = ? WHERE id = ?", (code, activity_id))
    db.commit()
    return {"id": activity_id, "activity_code": code, "message": "Evento semanal criado com sucesso!"}


# ── Fluxo de aprovação: veterano → professor → admin ───────────────────────

@router.patch("/activities/{activity_id}/professor-review")
def professor_review(activity_id: int, body: ActivityReview, session: dict = Depends(require_professor), db: sqlite3.Connection = Depends(get_db)):
    if body.decision not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="Decisão inválida")

    act = db.execute("SELECT * FROM activities WHERE id = ?", (activity_id,)).fetchone()
    if not act:
        raise HTTPException(status_code=404, detail="Atividade não encontrada")
    if act["status"] != "pending_professor":
        raise HTTPException(status_code=400, detail="Esta atividade não está aguardando avaliação do professor")

    if body.decision == "approve":
        if body.acc_hours < 0:
            raise HTTPException(status_code=400, detail="Valor de horas ACC inválido")
        db.execute(
            "UPDATE activities SET status = 'pending_admin', acc_hours = ?, approved_by_professor_id = ? WHERE id = ?",
            (body.acc_hours, session["professor_id"], activity_id),
        )
        db.commit()
        return {"id": activity_id, "status": "pending_admin", "message": "Proposta avaliada e enviada para aprovação final da coordenação"}

    db.execute(
        "UPDATE activities SET status = 'rejected', approved_by_professor_id = ? WHERE id = ?",
        (session["professor_id"], activity_id),
    )
    db.commit()
    return {"id": activity_id, "status": "rejected", "message": "Proposta recusada"}


@router.patch("/activities/{activity_id}/admin-review")
def admin_review(activity_id: int, body: ActivityReview, session: dict = Depends(require_admin), db: sqlite3.Connection = Depends(get_db)):
    if body.decision not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="Decisão inválida")

    act = db.execute("SELECT * FROM activities WHERE id = ?", (activity_id,)).fetchone()
    if not act:
        raise HTTPException(status_code=404, detail="Atividade não encontrada")
    if act["status"] != "pending_admin":
        raise HTTPException(status_code=400, detail="Esta atividade não está aguardando aprovação final")

    if body.decision == "approve":
        if body.acc_hours < 0:
            raise HTTPException(status_code=400, detail="Valor de horas ACC inválido")
        # Toda atividade aprovada recebe automaticamente um código de identificação único.
        code = generate_activity_code(activity_id)
        db.execute(
            "UPDATE activities SET status = 'approved', acc_hours = ?, activity_code = ?, approved_by_admin = 1 WHERE id = ?",
            (body.acc_hours, code, activity_id),
        )
        db.commit()
        return {"id": activity_id, "status": "approved", "activity_code": code, "message": "Atividade aprovada e publicada!"}

    db.execute("UPDATE activities SET status = 'rejected' WHERE id = ?", (activity_id,))
    db.commit()
    return {"id": activity_id, "status": "rejected", "message": "Proposta recusada pela coordenação"}


@router.patch("/activities/{activity_id}/toggle-active")
def toggle_activity_active(activity_id: int, session: dict = Depends(require_admin), db: sqlite3.Connection = Depends(get_db)):
    act = db.execute("SELECT * FROM activities WHERE id = ?", (activity_id,)).fetchone()
    if not act:
        raise HTTPException(status_code=404, detail="Atividade não encontrada")

    if act["status"] == "approved":
        db.execute("UPDATE activities SET status = 'rejected' WHERE id = ?", (activity_id,))
        new_status = "rejected"
    elif act["status"] == "rejected" and act["approved_by_admin"]:
        db.execute("UPDATE activities SET status = 'approved' WHERE id = ?", (activity_id,))
        new_status = "approved"
    else:
        raise HTTPException(status_code=400, detail="Esta atividade não pode ser alternada")

    db.commit()
    return {"id": activity_id, "status": new_status}
