"""
Conexão com o banco de dados SQLite.

IMPORTANTE — correção de performance:
Antes, cada conexão era aberta no modo padrão "rollback journal" do SQLite,
que bloqueia o banco inteiro durante qualquer escrita. Em uma aplicação com
várias requisições concorrentes (ex.: um aluno se inscrevendo enquanto um
professor lista atividades), isso fazia com que requisições de LEITURA
ficassem paradas esperando o lock por até vários segundos — exatamente o
sintoma relatado de "demora muito para atualizar".

A correção usa:
  - WAL (Write-Ahead Logging): leitores não bloqueiam escritores e vice-versa.
  - busy_timeout: se ainda houver contenção, a conexão espera um tempo curto
    e tenta novamente em vez de falhar/travar indefinidamente.
  - synchronous=NORMAL: seguro em modo WAL e bem mais rápido que FULL.
"""
import sqlite3
from app.core.config import DB_PATH

_WAL_INITIALIZED = False


def _ensure_wal_mode():
    """Ativa o modo WAL uma única vez por processo (é uma configuração persistida no arquivo do banco)."""
    global _WAL_INITIALIZED
    if _WAL_INITIALIZED:
        return
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.commit()
    conn.close()
    _WAL_INITIALIZED = True


def get_connection() -> sqlite3.Connection:
    """Abre uma nova conexão já configurada para baixa latência sob concorrência.

    check_same_thread=False é seguro aqui: cada requisição HTTP recebe sua
    própria conexão isolada via a dependency get_db() (nunca é compartilhada
    entre requisições). A ressalva existe porque o FastAPI executa rotas
    síncronas em um threadpool gerenciado pelo anyio, e o generator de
    get_db() pode ser finalizado (o bloco `finally: conn.close()`) em uma
    thread do pool diferente daquela que abriu a conexão originalmente —
    sem essa flag, o SQLite recusa o fechamento com
    "SQLite objects created in a thread can only be used in that same thread"
    sob carga concorrente real."""
    _ensure_wal_mode()
    conn = sqlite3.connect(DB_PATH, timeout=10, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    return conn


def get_db():
    """Dependency do FastAPI: fornece uma conexão por requisição e garante o fechamento."""
    conn = get_connection()
    try:
        yield conn
    finally:
        conn.close()
