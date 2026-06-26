from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TestCaseOut(BaseModel):
    id: int
    name: str
    status: str
    duration_ms: float | None = None
    message: str | None = None
    stack_trace: str | None = None

    model_config = {"from_attributes": True}


class TestRunOut(BaseModel):
    id: int
    filename: str
    framework: str
    total: int
    passed: int
    failed: int
    skipped: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class TestRunDetailOut(TestRunOut):
    test_cases: list[TestCaseOut]


class TestRunListOut(BaseModel):
    items: list[TestRunOut]
    total: int


class UploadOut(BaseModel):
    run_id: int
    filename: str
    total: int
    passed: int
    failed: int
    skipped: int
    message: str


class ChatRequest(BaseModel):
    query: str = Field(min_length=3)


class ChatSource(BaseModel):
    test_name: str
    run_id: int
    status: str
    excerpt: str


class ChatResponse(BaseModel):
    id: int
    query: str
    root_cause: str
    likely_culprits: list[str]
    suggested_fix: str
    confidence: float
    sources: list[ChatSource]
    raw_response: str


class FeedbackRequest(BaseModel):
    helpful: bool


class TrendPoint(BaseModel):
    date: str
    passed: int
    failed: int


class TrendsOut(BaseModel):
    points: list[TrendPoint]


class DashboardSummary(BaseModel):
    total_runs: int
    total_tests: int
    total_passed: int
    total_failed: int
    recent_runs: list[TestRunOut]
