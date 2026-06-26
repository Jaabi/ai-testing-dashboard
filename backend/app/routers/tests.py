from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.database import get_db
from app.models.test_run import TestRun
from app.models.user import User
from app.schemas import DashboardSummary, TestRunDetailOut, TestRunListOut, TestRunOut

router = APIRouter(prefix="/tests", tags=["tests"])


@router.get("", response_model=TestRunListOut)
def list_tests(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TestRunListOut:
    query = db.query(TestRun).filter(TestRun.user_id == current_user.id).order_by(TestRun.uploaded_at.desc())
    total = query.count()
    items = query.offset(skip).limit(limit).all()
    return TestRunListOut(items=items, total=total)


@router.get("/summary", response_model=DashboardSummary)
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardSummary:
    runs = (
        db.query(TestRun)
        .filter(TestRun.user_id == current_user.id)
        .order_by(TestRun.uploaded_at.desc())
        .all()
    )
    return DashboardSummary(
        total_runs=len(runs),
        total_tests=sum(run.total for run in runs),
        total_passed=sum(run.passed for run in runs),
        total_failed=sum(run.failed for run in runs),
        recent_runs=runs[:5],
    )


@router.get("/{run_id}", response_model=TestRunDetailOut)
def get_test_run(
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TestRunDetailOut:
    run = db.query(TestRun).filter(TestRun.id == run_id, TestRun.user_id == current_user.id).first()
    if not run:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test run not found")
    return run
