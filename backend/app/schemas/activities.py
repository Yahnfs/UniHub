"""Modelos Pydantic para atividades, inscrições, dúvidas e mentorias."""
from typing import Optional

from pydantic import BaseModel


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


class WeeklyActivityCreate(BaseModel):
    title: str
    description: str
    weekday: str
    time_start: str
    time_end: str
    location: str
    acc_hours: int
    max_slots: int


class ActivityReview(BaseModel):
    acc_hours: int
    decision: str  # 'approve' | 'reject'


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
