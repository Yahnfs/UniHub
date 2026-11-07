"""Rota de estatísticas agregadas, usada pelos painéis (Portal, Professor, Admin)."""
import sqlite3

from fastapi import APIRouter, Depends

from app.core.database import get_db

router = APIRouter(tags=["stats"])


@router.get("/stats")
def get_stats(db: sqlite3.Connection = Depends(get_db)):
    total_activities = db.execute("SELECT COUNT(*) FROM activities WHERE status = 'approved'").fetchone()[0]
    pending_professor = db.execute("SELECT COUNT(*) FROM activities WHERE status = 'pending_professor'").fetchone()[0]
    pending_admin = db.execute("SELECT COUNT(*) FROM activities WHERE status = 'pending_admin'").fetchone()[0]
    total_users = db.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    total_veterans = db.execute("SELECT COUNT(*) FROM users WHERE role = 'veterano'").fetchone()[0]
    total_enrollments = db.execute("SELECT COUNT(*) FROM enrollments").fetchone()[0]
    total_acc_hours = db.execute("SELECT SUM(acc_hours) FROM activities WHERE status = 'approved'").fetchone()[0] or 0
    total_professors = db.execute("SELECT COUNT(*) FROM professors").fetchone()[0]
    total_doubts = db.execute("SELECT COUNT(*) FROM doubts").fetchone()[0]
    return {
        "total_activities": total_activities,
        "pending_activities": pending_professor,
        "pending_professor": pending_professor,
        "pending_admin": pending_admin,
        "total_users": total_users,
        "total_veterans": total_veterans,
        "total_enrollments": total_enrollments,
        "total_acc_hours": total_acc_hours,
        "total_professors": total_professors,
        "total_doubts": total_doubts,
    }
