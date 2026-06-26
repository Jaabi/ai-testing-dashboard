from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.config import settings
from app.database import get_db
from app.models.test_case import TestCase
from app.models.test_run import TestRun
from app.models.user import User
from app.schemas import UploadOut
from app.services.ingestion import ingest_test_failures
from app.services.parsers import parse_upload

router = APIRouter(tags=["upload"])


@router.post("/upload", response_model=UploadOut)
async def upload_test_results(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UploadOut:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

    lower = file.filename.lower()
    if not (lower.endswith(".xml") or lower.endswith(".json")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only .xml and .json files are supported")

    raw = await file.read()
    if len(raw) > settings.max_upload_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File exceeds 10MB limit")

    content = raw.decode("utf-8", errors="replace")
    try:
        parsed = parse_upload(file.filename, content)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    run = TestRun(
        user_id=current_user.id,
        filename=file.filename,
        framework=parsed.framework,
        total=parsed.total,
        passed=parsed.passed,
        failed=parsed.failed,
        skipped=parsed.skipped,
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    upload_path = Path(settings.upload_dir) / str(current_user.id) / str(run.id)
    upload_path.mkdir(parents=True, exist_ok=True)
    (upload_path / file.filename).write_text(content, encoding="utf-8")

    test_cases: list[TestCase] = []
    for item in parsed.test_cases:
        test_case = TestCase(
            run_id=run.id,
            name=item.name,
            status=item.status,
            duration_ms=item.duration_ms,
            message=item.message,
            stack_trace=item.stack_trace,
        )
        db.add(test_case)
        test_cases.append(test_case)

    db.commit()
    for test_case in test_cases:
        db.refresh(test_case)

    chunks = ingest_test_failures(current_user.id, run.id, test_cases)

    return UploadOut(
        run_id=run.id,
        filename=run.filename,
        total=run.total,
        passed=run.passed,
        failed=run.failed,
        skipped=run.skipped,
        message=f"Uploaded and indexed {chunks} failure chunks.",
    )
