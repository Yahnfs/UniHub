"""Modelos Pydantic (payloads de entrada) para autenticação, registro e recuperação de senha."""
from typing import Optional

from pydantic import BaseModel


class AdminLogin(BaseModel):
    login: str
    password: str


class ProfessorLogin(BaseModel):
    cpf: str
    password: str


class UserLogin(BaseModel):
    matricula: str
    password: str


class StudentCreate(BaseModel):
    name: str
    email: Optional[str] = None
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
    email: Optional[str] = None
    phone: str
    cpf: str
    birth_year: int
    matricula: str
    curso: str
    periodo: int
    professor_id: int
    verification_token: str
    password: str


class PasswordResetRequest(BaseModel):
    account_type: str  # 'student' | 'professor'
    identifier: str  # matricula (student) or cpf (professor)


class PasswordResetConfirm(BaseModel):
    account_type: str
    identifier: str
    code: str
    new_password: str
