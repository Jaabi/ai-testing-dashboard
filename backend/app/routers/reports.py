from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.database import get_db
from app.models.chat_message import ChatMessage
from app.models.test_case import TestCase
from app.models.test_run import TestRun
from app.models.user import User
from app.schemas import TrendPoint, TrendsOut

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/trends", response_model=TrendsOut)
def trends(
    days: int = Query(30, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TrendsOut:
    since = datetime.now(timezone.utc) - timedelta(days=days)
    runs = (
        db.query(TestRun)
        .filter(TestRun.user_id == current_user.id, TestRun.uploaded_at >= since)
        .order_by(TestRun.uploaded_at.asc())
        .all()
    )

    buckets: dict[str, dict[str, int]] = defaultdict(lambda: {"passed": 0, "failed": 0})
    for run in runs:
        day = run.uploaded_at.date().isoformat()
        buckets[day]["passed"] += run.passed
        buckets[day]["failed"] += run.failed

    points = [
        TrendPoint(date=day, passed=values["passed"], failed=values["failed"])
        for day, values in sorted(buckets.items())
    ]
    return TrendsOut(points=points)


@router.get("/export/{run_id}")
def export_report(
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PlainTextResponse:
    run = db.query(TestRun).filter(TestRun.id == run_id, TestRun.user_id == current_user.id).first()
    if not run:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test run not found")

    failures = db.query(TestCase).filter(TestCase.run_id == run.id, TestCase.status == "failed").all()
    latest_chat = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.created_at.desc())
        .first()
    )

    lines = [
        f"# Test Run Report: {run.filename}",
        "",
        f"- Run ID: {run.id}",
        f"- Uploaded: {run.uploaded_at.isoformat()}",
        f"- Total: {run.total} | Passed: {run.passed} | Failed: {run.failed} | Skipped: {run.skipped}",
        "",
        "## Failing Tests",
    ]

    for failure in failures:
        lines.extend(
            [
                "",
                f"### {failure.name}",
                f"Message: {failure.message or 'N/A'}",
                "",
                failure.stack_trace or "No stack trace available.",
            ]
        )

    if latest_chat:
        lines.extend(
            [
                "",
                "## Latest AI Investigation",
                f"Query: {latest_chat.query}",
                "",
                latest_chat.response,
            ]
        )

    content = "\n".join(lines)
    return PlainTextResponse(content, media_type="text/markdown")
