from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
import sqlite3
import hashlib
import secrets
import string
import os

app = FastAPI(title="UniHub API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "unihub.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token(length=8):
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS professors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            cpf TEXT UNIQUE NOT NULL,
            phone TEXT NOT NULL,
            areas TEXT DEFAULT '',
            turmas TEXT DEFAULT '',
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS professor_tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            professor_id INTEGER NOT NULL,
            token TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (professor_id) REFERENCES professors(id)
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            cpf TEXT UNIQUE NOT NULL,
            birth_year INTEGER NOT NULL,
            matricula TEXT UNIQUE NOT NULL,
            curso TEXT NOT NULL,
            periodo INTEGER NOT NULL,
            professor_id INTEGER,
            role TEXT NOT NULL DEFAULT 'calouro',
            areas TEXT DEFAULT '',
            bio TEXT DEFAULT '',
            verified_by_professor_id INTEGER,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (professor_id) REFERENCES professors(id),
            FOREIGN KEY (verified_by_professor_id) REFERENCES professors(id)
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token TEXT UNIQUE NOT NULL,
            user_id INTEGER,
            user_type TEXT NOT NULL,
            professor_id INTEGER,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS activities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            activity_code TEXT UNIQUE,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            date TEXT NOT NULL,
            time_start TEXT NOT NULL,
            time_end TEXT NOT NULL,
            location TEXT NOT NULL,
            responsible_id INTEGER NOT NULL,
            responsible_name TEXT NOT NULL,
            acc_hours INTEGER NOT NULL,
            max_slots INTEGER NOT NULL,
            status TEXT DEFAULT 'pending',
            linked_doubt_ids TEXT DEFAULT '',
            approved_by_professor_id INTEGER,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (responsible_id) REFERENCES users(id)
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS enrollments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            activity_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            user_name TEXT NOT NULL,
            user_matricula TEXT NOT NULL,
            user_curso TEXT NOT NULL,
            user_periodo INTEGER NOT NULL,
            topic_interest TEXT DEFAULT '',
            enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (activity_id) REFERENCES activities(id),
            FOREIGN KEY (user_id) REFERENCES users(id),
            UNIQUE(activity_id, user_id)
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS mentoring_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            veteran_id INTEGER NOT NULL,
            freshman_id INTEGER,
            freshman_name TEXT NOT NULL,
            subject TEXT NOT NULL,
            message TEXT DEFAULT '',
            status TEXT DEFAULT 'pending',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS doubts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            doubt_code TEXT UNIQUE NOT NULL,
            author_id INTEGER NOT NULL,
            subject TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (author_id) REFERENCES users(id)
        )
    """)

    conn.commit()
    conn.close()

init_db()

# ── Auth helpers ────────────────────────────────────────

def get_current_session(authorization: Optional[str] = Header(None), db: sqlite3.Connection = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Não autenticado")
    token = authorization.split(" ", 1)[1]
    session = db.execute("SELECT * FROM sessions WHERE token = ?", (token,)).fetchone()
    if not session:
        raise HTTPException(status_code=401, detail="Sessão inválida")
    return dict(session)

def require_admin(session = Depends(get_current_session)):
    if session["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Apenas administradores")
    return session

def require_professor(session = Depends(get_current_session)):
    if session["user_type"] != "professor":
        raise HTTPException(status_code=403, detail="Apenas professores")
    return session

def require_user(session = Depends(get_current_session)):
    if session["user_type"] not in ("calouro", "veterano", "admin"):
        raise HTTPException(status_code=403, detail="Acesso negado")
    return session

def require_veteran_or_admin(session = Depends(get_current_session)):
    if session["user_type"] not in ("veterano", "admin"):
        raise HTTPException(status_code=403, detail="Apenas veteranos ou administradores")
    return session

def get_or_create_professor_token(professor_id: int, db: sqlite3.Connection):
    row = db.execute(
        "SELECT * FROM professor_tokens WHERE professor_id = ? ORDER BY created_at DESC LIMIT 1",
        (professor_id,)
    ).fetchone()
    if row:
        created = datetime.fromisoformat(row["created_at"])
        if datetime.utcnow() - created < timedelta(minutes=30):
            return dict(row)
    token = generate_token(8)
    db.execute(
        "INSERT INTO professor_tokens (professor_id, token, created_at) VALUES (?, ?, ?)",
        (professor_id, token, datetime.utcnow().isoformat())
    )
    db.commit()
    row = db.execute(
        "SELECT * FROM professor_tokens WHERE professor_id = ? ORDER BY created_at DESC LIMIT 1",
        (professor_id,)
    ).fetchone()
    return dict(row)

def generate_activity_code(activity_id: int) -> str:
    return f"UH-{activity_id:05d}"

def generate_doubt_code(doubt_id: int) -> str:
    return f"DV-{doubt_id:04d}"

# ── Models ──────────────────────────────────────────────

class AdminLogin(BaseModel):
    login: str
    password: str

class ProfessorLogin(BaseModel):
    cpf: str
    password: str

class UserLogin(BaseModel):
    matricula: str
    password: str

class ProfessorCreate(BaseModel):
    name: str
    cpf: str
    phone: str
    areas: str = ""
    turmas: str = ""
    password: str

class StudentCreate(BaseModel):
    name: str
    phone: str
    cpf: str
    birth_year: int
    matricula: str
    curso: str
    periodo: int
    professor_id: int
    password: str

class VeteranCreate(BaseModel):
    name: str
    phone: str
    cpf: str
    birth_year: int
    matricula: str
    curso: str
    periodo: int
    professor_id: int
    verification_token: str
    password: str

class UserUpdate(BaseModel):
    areas: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None

class ActivityCreate(BaseModel):
    title: str
    description: str
    date: str
    time_start: str
    time_end: str
    location: str
    acc_hours: int
    max_slots: int
    linked_doubt_ids: str = ""

class ActivityStatusUpdate(BaseModel):
    status: str

class EnrollmentCreate(BaseModel):
    activity_id: int
    topic_interest: str = ""

class DoubtCreate(BaseModel):
    subject: str
    content: str

class MentoringCreate(BaseModel):
    veteran_id: int
    freshman_id: Optional[int] = None
    freshman_name: str
    subject: str
    message: str = ""

# ── Auth Routes ──────────────────────────────────────────

@app.post("/auth/admin/login")
def admin_login(body: AdminLogin, db: sqlite3.Connection = Depends(get_db)):
    if body.login != "UniSales" or body.password != "UniHub2026":
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    token = secrets.token_hex(32)
    db.execute("INSERT INTO sessions (token, user_type) VALUES (?, 'admin')", (token,))
    db.commit()
    return {"token": token, "user_type": "admin", "name": "Admin UniHub", "id": 0}

@app.post("/auth/professor/login")
def professor_login(body: ProfessorLogin, db: sqlite3.Connection = Depends(get_db)):
    prof = db.execute("SELECT * FROM professors WHERE cpf = ?", (body.cpf,)).fetchone()
    if not prof or prof["password_hash"] != hash_password(body.password):
        raise HTTPException(status_code=401, detail="CPF ou senha inválidos")
    token = secrets.token_hex(32)
    db.execute("INSERT INTO sessions (token, user_type, professor_id) VALUES (?, 'professor', ?)", (token, prof["id"]))
    db.commit()
    d = dict(prof)
    d["password_hash"] = None
    d["user_type"] = "professor"
    d["token"] = token
    return d

@app.post("/auth/student/login")
def student_login(body: UserLogin, db: sqlite3.Connection = Depends(get_db)):
    user = db.execute("SELECT * FROM users WHERE matricula = ?", (body.matricula,)).fetchone()
    if not user or user["password_hash"] != hash_password(body.password):
        raise HTTPException(status_code=401, detail="Matrícula ou senha inválidos")
    token = secrets.token_hex(32)
    db.execute("INSERT INTO sessions (token, user_type, user_id) VALUES (?, ?, ?)", (token, user["role"], user["id"]))
    db.commit()
    d = dict(user)
    d["password_hash"] = None
    d["user_type"] = user["role"]
    d["token"] = token
    return d

@app.post("/auth/logout")
def logout(authorization: Optional[str] = Header(None), db: sqlite3.Connection = Depends(get_db)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        db.execute("DELETE FROM sessions WHERE token = ?", (token,))
        db.commit()
    return {"ok": True}

@app.get("/auth/me")
def me(session = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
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

# ── Admin routes ────────────────────────────────────────

@app.post("/admin/professors", status_code=201)
def create_professor(body: ProfessorCreate, session = Depends(require_admin), db: sqlite3.Connection = Depends(get_db)):
    try:
        cur = db.execute(
            "INSERT INTO professors (name, cpf, phone, areas, turmas, password_hash) VALUES (?,?,?,?,?,?)",
            (body.name, body.cpf, body.phone, body.areas, body.turmas, hash_password(body.password))
        )
        db.commit()
        return {"id": cur.lastrowid, "name": body.name, "message": "Professor criado com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="CPF já cadastrado")

@app.get("/professors")
def list_professors(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT id, name, areas, turmas FROM professors ORDER BY name").fetchall()
    return [dict(r) for r in rows]

@app.get("/professors/{professor_id}")
def get_professor(professor_id: int, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT id, name, areas, turmas, phone FROM professors WHERE id = ?", (professor_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Professor não encontrado")
    return dict(row)

# ── Professor token management ──────────────────────────

@app.get("/professor/token")
def get_my_token(session = Depends(require_professor), db: sqlite3.Connection = Depends(get_db)):
    tok = get_or_create_professor_token(session["professor_id"], db)
    created = datetime.fromisoformat(tok["created_at"])
    expires_at = created + timedelta(minutes=30)
    remaining = max(0, int((expires_at - datetime.utcnow()).total_seconds()))
    return {"token": tok["token"], "expires_in_seconds": remaining, "created_at": tok["created_at"]}

@app.post("/professor/token/refresh")
def refresh_token(session = Depends(require_professor), db: sqlite3.Connection = Depends(get_db)):
    new_tok = generate_token(8)
    db.execute(
        "INSERT INTO professor_tokens (professor_id, token, created_at) VALUES (?, ?, ?)",
        (session["professor_id"], new_tok, datetime.utcnow().isoformat())
    )
    db.commit()
    return {"token": new_tok, "expires_in_seconds": 1800}

# ── User registration ────────────────────────────────────

@app.post("/register/student", status_code=201)
def register_student(body: StudentCreate, db: sqlite3.Connection = Depends(get_db)):
    prof = db.execute("SELECT id FROM professors WHERE id = ?", (body.professor_id,)).fetchone()
    if not prof:
        raise HTTPException(status_code=400, detail="Professor não encontrado")
    try:
        cur = db.execute(
            "INSERT INTO users (name, phone, cpf, birth_year, matricula, curso, periodo, professor_id, role, password_hash) VALUES (?,?,?,?,?,?,?,?,'calouro',?)",
            (body.name, body.phone, body.cpf, body.birth_year, body.matricula, body.curso, body.periodo, body.professor_id, hash_password(body.password))
        )
        db.commit()
        return {"id": cur.lastrowid, "message": "Conta de aluno criada com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="CPF ou matrícula já cadastrados")

@app.post("/register/veteran", status_code=201)
def register_veteran(body: VeteranCreate, db: sqlite3.Connection = Depends(get_db)):
    if body.periodo < 4:
        raise HTTPException(status_code=400, detail="Apenas alunos do 4° período ou superior podem criar conta de veterano")
    prof = db.execute("SELECT id FROM professors WHERE id = ?", (body.professor_id,)).fetchone()
    if not prof:
        raise HTTPException(status_code=400, detail="Professor não encontrado")
    tok = db.execute(
        "SELECT * FROM professor_tokens WHERE professor_id = ? ORDER BY created_at DESC LIMIT 1",
        (body.professor_id,)
    ).fetchone()
    if not tok:
        raise HTTPException(status_code=400, detail="Token inválido ou expirado")
    created = datetime.fromisoformat(tok["created_at"])
    if datetime.utcnow() - created > timedelta(minutes=30):
        raise HTTPException(status_code=400, detail="Token expirado. Solicite um novo ao professor")
    if tok["token"] != body.verification_token.upper().strip():
        raise HTTPException(status_code=400, detail="Token de verificação inválido")
    try:
        cur = db.execute(
            "INSERT INTO users (name, phone, cpf, birth_year, matricula, curso, periodo, professor_id, role, verified_by_professor_id, password_hash) VALUES (?,?,?,?,?,?,?,?,'veterano',?,?)",
            (body.name, body.phone, body.cpf, body.birth_year, body.matricula, body.curso, body.periodo, body.professor_id, body.professor_id, hash_password(body.password))
        )
        db.commit()
        return {"id": cur.lastrowid, "message": "Conta de veterano criada e verificada!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="CPF ou matrícula já cadastrados")

# ── User profile management ──────────────────────────────

@app.get("/users/{user_id}")
def get_user(user_id: int, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT id, name, matricula, curso, periodo, role, areas, bio, phone, verified_by_professor_id, professor_id, birth_year FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return dict(row)

@app.patch("/users/{user_id}")
def update_user(user_id: int, body: UserUpdate, session = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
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

@app.get("/users")
def list_users(role: Optional[str] = None, db: sqlite3.Connection = Depends(get_db)):
    q = "SELECT id, name, matricula, curso, periodo, role, areas, bio, verified_by_professor_id FROM users"
    params = []
    if role:
        q += " WHERE role = ?"
        params.append(role)
    rows = db.execute(q, params).fetchall()
    return [dict(r) for r in rows]

@app.get("/veterans/search")
def search_veterans(q: str = "", db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute(
        "SELECT id, name, matricula, curso, periodo, role, areas, bio, verified_by_professor_id FROM users WHERE role = 'veterano' AND (areas LIKE ? OR name LIKE ? OR bio LIKE ?)",
        (f"%{q}%", f"%{q}%", f"%{q}%")
    ).fetchall()
    return [dict(r) for r in rows]

# ── Activities ───────────────────────────────────────────

@app.get("/activities")
def list_activities(status: Optional[str] = None, search: Optional[str] = None, db: sqlite3.Connection = Depends(get_db)):
    q = "SELECT a.*, (SELECT COUNT(*) FROM enrollments e WHERE e.activity_id = a.id) as enrolled_count FROM activities a WHERE 1=1"
    params = []
    if status:
        q += " AND a.status = ?"
        params.append(status)
    if search:
        q += " AND (a.title LIKE ? OR a.description LIKE ?)"
        params += [f"%{search}%", f"%{search}%"]
    q += " ORDER BY a.date ASC"
    rows = db.execute(q, params).fetchall()
    return [dict(r) for r in rows]

@app.get("/activities/{activity_id}")
def get_activity(activity_id: int, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute(
        "SELECT a.*, (SELECT COUNT(*) FROM enrollments e WHERE e.activity_id = a.id) as enrolled_count FROM activities a WHERE a.id = ?",
        (activity_id,)
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Atividade não encontrada")
    return dict(row)

@app.post("/activities", status_code=201)
def create_activity(act: ActivityCreate, session = Depends(require_veteran_or_admin), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] == "admin":
        responsible_id = 0
        responsible_name = "Admin UniHub"
    else:
        user = db.execute("SELECT * FROM users WHERE id = ?", (session["user_id"],)).fetchone()
        responsible_id = user["id"]
        responsible_name = user["name"]
    cur = db.execute(
        "INSERT INTO activities (title,description,date,time_start,time_end,location,responsible_id,responsible_name,acc_hours,max_slots,linked_doubt_ids) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        (act.title, act.description, act.date, act.time_start, act.time_end, act.location, responsible_id, responsible_name, act.acc_hours, act.max_slots, act.linked_doubt_ids)
    )
    db.commit()
    return {"id": cur.lastrowid, "message": "Atividade criada e aguardando aprovação"}

@app.patch("/activities/{activity_id}/status")
def update_activity_status(activity_id: int, body: ActivityStatusUpdate, session = Depends(require_professor), db: sqlite3.Connection = Depends(get_db)):
    if body.status not in ("approved", "rejected", "pending"):
        raise HTTPException(status_code=400, detail="Status inválido")
    act = db.execute("SELECT id FROM activities WHERE id = ?", (activity_id,)).fetchone()
    if not act:
        raise HTTPException(status_code=404, detail="Atividade não encontrada")
    if body.status == "approved":
        activity_code = generate_activity_code(activity_id)
        db.execute(
            "UPDATE activities SET status = ?, activity_code = ?, approved_by_professor_id = ? WHERE id = ?",
            (body.status, activity_code, session["professor_id"], activity_id)
        )
    else:
        db.execute("UPDATE activities SET status = ?, approved_by_professor_id = NULL, activity_code = NULL WHERE id = ?", (body.status, activity_id))
    db.commit()
    activity_code = generate_activity_code(activity_id) if body.status == "approved" else None
    return {"id": activity_id, "status": body.status, "activity_code": activity_code}

# ── Enrollments ──────────────────────────────────────────

@app.get("/activities/{activity_id}/enrollments")
def list_enrollments(activity_id: int, db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT * FROM enrollments WHERE activity_id = ?", (activity_id,)).fetchall()
    return [dict(r) for r in rows]

@app.post("/enrollments", status_code=201)
def enroll(enr: EnrollmentCreate, session = Depends(require_user), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] == "admin":
        raise HTTPException(status_code=400, detail="Admin não pode se inscrever")
    user_id = session["user_id"]
    user = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    act = db.execute(
        "SELECT max_slots, (SELECT COUNT(*) FROM enrollments WHERE activity_id = ?) as cnt FROM activities WHERE id = ? AND status = 'approved'",
        (enr.activity_id, enr.activity_id)
    ).fetchone()
    if not act:
        raise HTTPException(status_code=404, detail="Atividade não encontrada ou não aprovada")
    if act["cnt"] >= act["max_slots"]:
        raise HTTPException(status_code=400, detail="Vagas esgotadas")
    try:
        cur = db.execute(
            "INSERT INTO enrollments (activity_id,user_id,user_name,user_matricula,user_curso,user_periodo,topic_interest) VALUES (?,?,?,?,?,?,?)",
            (enr.activity_id, user_id, user["name"], user["matricula"], user["curso"], user["periodo"], enr.topic_interest)
        )
        db.commit()
        return {"id": cur.lastrowid, "message": "Inscrição realizada com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Você já está inscrito nessa atividade")

# ── Doubts ─────────────────────────────────────────────

@app.post("/doubts", status_code=201)
def post_doubt(body: DoubtCreate, session = Depends(get_current_session), db: sqlite3.Connection = Depends(get_db)):
    if session["user_type"] not in ("calouro", "veterano"):
        raise HTTPException(status_code=403, detail="Apenas alunos podem postar dúvidas")
    user_id = session["user_id"]
    cur = db.execute(
        "INSERT INTO doubts (doubt_code, author_id, subject, content) VALUES ('TMP', ?, ?, ?)",
        (user_id, body.subject, body.content)
    )
    doubt_id = cur.lastrowid
    code = generate_doubt_code(doubt_id)
    db.execute("UPDATE doubts SET doubt_code = ? WHERE id = ?", (code, doubt_id))
    db.commit()
    return {"id": doubt_id, "doubt_code": code, "message": "Dúvida postada com sucesso!"}

@app.get("/doubts")
def list_doubts(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT id, doubt_code, subject, content, created_at FROM doubts ORDER BY created_at DESC").fetchall()
    return [dict(r) for r in rows]

# ── Stats ────────────────────────────────────────────────

# ── Mentoring ─────────────────────────────────────────────

@app.post("/mentoring-requests", status_code=201)
def create_mentoring_request(body: MentoringCreate, db: sqlite3.Connection = Depends(get_db)):
    cur = db.execute(
        "INSERT INTO mentoring_requests (veteran_id, freshman_id, freshman_name, subject, message) VALUES (?,?,?,?,?)",
        (body.veteran_id, body.freshman_id, body.freshman_name, body.subject, body.message)
    )
    db.commit()
    return {"id": cur.lastrowid, "message": "Solicitação enviada com sucesso!"}

@app.get("/stats")
def get_stats(db: sqlite3.Connection = Depends(get_db)):
    total_activities = db.execute("SELECT COUNT(*) FROM activities WHERE status = 'approved'").fetchone()[0]
    pending = db.execute("SELECT COUNT(*) FROM activities WHERE status = 'pending'").fetchone()[0]
    total_users = db.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    total_veterans = db.execute("SELECT COUNT(*) FROM users WHERE role = 'veterano'").fetchone()[0]
    total_enrollments = db.execute("SELECT COUNT(*) FROM enrollments").fetchone()[0]
    total_acc_hours = db.execute("SELECT SUM(acc_hours) FROM activities WHERE status = 'approved'").fetchone()[0] or 0
    total_professors = db.execute("SELECT COUNT(*) FROM professors").fetchone()[0]
    total_doubts = db.execute("SELECT COUNT(*) FROM doubts").fetchone()[0]
    return {
        "total_activities": total_activities,
        "pending_activities": pending,
        "total_users": total_users,
        "total_veterans": total_veterans,
        "total_enrollments": total_enrollments,
        "total_acc_hours": total_acc_hours,
        "total_professors": total_professors,
        "total_doubts": total_doubts,
    }

@app.get("/")
def root():
    return {"message": "UniHub API v2 running"}
