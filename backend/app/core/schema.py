"""
Definição e inicialização do esquema do banco de dados.

Todas as tabelas usadas pela aplicação são criadas aqui. Isso mantém a
estrutura de dados visível em um único lugar, separada das rotas que a
consomem — antes, a criação de tabelas e as rotas de negócio ficavam
misturadas em um único arquivo de ~900 linhas.
"""
import sqlite3
from app.core.config import DB_PATH, ADMIN_PASSWORD
from app.core.security import hash_password


SCHEMA_STATEMENTS = [
    """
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
    """,
    """
    CREATE TABLE IF NOT EXISTS professor_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        professor_id INTEGER NOT NULL,
        token TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (professor_id) REFERENCES professors(id)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT,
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
    """,
    """
    CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT UNIQUE NOT NULL,
        user_id INTEGER,
        user_type TEXT NOT NULL,
        professor_id INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        activity_code TEXT UNIQUE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        date TEXT NOT NULL,
        time_start TEXT NOT NULL,
        time_end TEXT NOT NULL,
        location TEXT NOT NULL,
        responsible_id INTEGER,
        responsible_name TEXT NOT NULL,
        acc_hours INTEGER NOT NULL,
        original_acc_hours INTEGER NOT NULL DEFAULT 0,
        max_slots INTEGER NOT NULL,
        status TEXT DEFAULT 'pending_professor',
        linked_doubt_ids TEXT DEFAULT '',
        approved_by_professor_id INTEGER,
        approved_by_admin INTEGER DEFAULT 0,
        is_weekly INTEGER DEFAULT 0,
        weekday TEXT DEFAULT '',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (responsible_id) REFERENCES users(id)
    )
    """,
    """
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
    """,
    """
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
    """,
    """
    CREATE TABLE IF NOT EXISTS doubts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        doubt_code TEXT UNIQUE NOT NULL,
        author_id INTEGER NOT NULL,
        subject TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (author_id) REFERENCES users(id)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_type TEXT NOT NULL,
        account_id INTEGER NOT NULL,
        code TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
    """,
]

# Migrações incrementais: colunas adicionadas após a criação inicial das tabelas.
# Mantemos isso separado do CREATE TABLE para preservar bancos já existentes.
ACTIVITIES_MIGRATIONS = {
    "original_acc_hours": "ALTER TABLE activities ADD COLUMN original_acc_hours INTEGER NOT NULL DEFAULT 0",
    "approved_by_admin": "ALTER TABLE activities ADD COLUMN approved_by_admin INTEGER DEFAULT 0",
    "is_weekly": "ALTER TABLE activities ADD COLUMN is_weekly INTEGER DEFAULT 0",
    "weekday": "ALTER TABLE activities ADD COLUMN weekday TEXT DEFAULT ''",
}
USERS_MIGRATIONS = {
    "email": "ALTER TABLE users ADD COLUMN email TEXT",
}


def _apply_migrations(cursor: sqlite3.Cursor, table: str, migrations: dict):
    existing_cols = {row[1] for row in cursor.execute(f"PRAGMA table_info({table})").fetchall()}
    for column, ddl in migrations.items():
        if column not in existing_cols:
            cursor.execute(ddl)


def init_db():
    """Cria as tabelas (se não existirem), aplica migrações e garante a conta única de admin."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    for statement in SCHEMA_STATEMENTS:
        cursor.execute(statement)

    _apply_migrations(cursor, "activities", ACTIVITIES_MIGRATIONS)
    _apply_migrations(cursor, "users", USERS_MIGRATIONS)

    conn.commit()
    conn.close()
