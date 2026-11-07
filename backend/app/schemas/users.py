"""Modelos Pydantic para perfis de usuário (aluno/veterano) e professor."""
from typing import Optional

from pydantic import BaseModel


class ProfessorCreate(BaseModel):
    name: str
    cpf: str
    phone: str
    areas: str = ""
    turmas: str = ""
    password: str


class UserUpdate(BaseModel):
    areas: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None


class AccountDelete(BaseModel):
    security_password: str
