"""
Rotas de inscrição em atividades e consulta de inscrições/horas ACC do usuário.
"""
import sqlite3
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from app.core.auth_deps import get_current_session, require_user
from app.core.database import get_db
from app.schemas.activities import EnrollmentCreate

router = APIRouter(tags=["enrollments"])


@router.get("/activities/{activity_id}/enrollments")
def list_enrollments(activity_id: int, db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT * FROM enrollments WHERE activity_id = ?", (activity_id,)).fetchall()
    return [dict(r) for r in rows]


@router.post("/enrollments", status_code=201)
def enroll(enr: EnrollmentCreate, session: dict = Depends(require_user), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] == "admin":
        raise HTTPException(status_code=400, detail="Admin não pode se inscrever")

    user_id = session["user_id"]
    user = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    act = db.execute(
        """SELECT max_slots, responsible_id, (SELECT COUNT(*) FROM enrollments WHERE activity_id = ?) as cnt
           FROM activities WHERE id = ? AND status = 'approved'""",
        (enr.activity_id, enr.activity_id),
    ).fetchone()

    if not act:
        raise HTTPException(status_code=404, detail="Atividade não encontrada ou não aprovada")
    if act["responsible_id"] == user_id:
        raise HTTPException(status_code=400, detail="Você não pode se inscrever na atividade que você mesmo propôs")
    if act["cnt"] >= act["max_slots"]:
        raise HTTPException(status_code=400, detail="Vagas esgotadas")

    try:
        cur = db.execute(
            """INSERT INTO enrollments (activity_id, user_id, user_name, user_matricula, user_curso, user_periodo, topic_interest)
               VALUES (?,?,?,?,?,?,?)""",
            (enr.activity_id, user_id, user["name"], user["matricula"], user["curso"], user["periodo"], enr.topic_interest),
        )
        db.commit()
        return {"id": cur.lastrowid, "message": "Inscrição realizada com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Você já está inscrito nessa atividade")


@router.get("/users/{user_id}/enrollments")
def get_user_enrollments(user_id: int, session: dict = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
    if session.get("user_id") != user_id and session["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Sem permissão")

    today = datetime.utcnow().strftime("%Y-%m-%d")
    rows = db.execute(
        """SELECT e.id as enrollment_id, e.topic_interest, e.enrolled_at,
                  a.id as activity_id, a.activity_code, a.title, a.description, a.date,
                  a.time_start, a.time_end, a.location, a.acc_hours, a.responsible_name,
                  a.status, a.is_weekly,
                  CASE WHEN a.date < ? THEN 1 ELSE 0 END as is_past
           FROM enrollments e
           JOIN activities a ON a.id = e.activity_id
           WHERE e.user_id = ?
           ORDER BY a.date ASC""",
        (today, user_id),
    ).fetchall()
    return [dict(r) for r in rows]


@router.get("/users/{user_id}/acc-summary")
def get_acc_summary(user_id: int, db: sqlite3.Connection = Depends(get_db)):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    as_proposer = db.execute(
        "SELECT COALESCE(SUM(acc_hours), 0) FROM activities WHERE responsible_id = ? AND status = 'approved'",
        (user_id,),
    ).fetchone()[0]
    as_participant = db.execute(
        """SELECT COALESCE(SUM(a.acc_hours), 0) FROM enrollments e
           JOIN activities a ON a.id = e.activity_id
           WHERE e.user_id = ? AND a.status = 'approved' AND a.is_weekly = 0 AND a.date < ?""",
        (user_id, today),
    ).fetchone()[0]
    return {
        "as_proposer": as_proposer,
        "as_participant": as_participant,
        "total": as_proposer + as_participant,
    }
