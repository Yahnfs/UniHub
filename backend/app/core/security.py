"""
Funções utilitárias de segurança: hashing de senha e geração de tokens/códigos.
"""
import hashlib
import secrets
import string


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    return hash_password(password) == password_hash


def generate_alnum_token(length: int = 8) -> str:
    """Token alfanumérico maiúsculo, usado para verificação de veteranos."""
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))


def generate_numeric_code(length: int = 6) -> str:
    """Código numérico, usado para redefinição de senha."""
    return ''.join(secrets.choice(string.digits) for _ in range(length))


def generate_session_token() -> str:
    return secrets.token_hex(32)


def generate_activity_code(activity_id: int) -> str:
    return f"UH-{activity_id:05d}"


def generate_weekly_code(activity_id: int) -> str:
    return f"SEM-{activity_id:04d}"


def generate_doubt_code(doubt_id: int) -> str:
    return f"DV-{doubt_id:04d}"
