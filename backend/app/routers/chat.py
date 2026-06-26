import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.database import get_db
from app.models.chat_message import ChatMessage
from app.models.user import User
from app.schemas import ChatRequest, ChatResponse, ChatSource, FeedbackRequest
from app.services.rag import generate_investigation

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatResponse:
    parsed, contexts, raw = generate_investigation(current_user.id, payload.query)

    message = ChatMessage(
        user_id=current_user.id,
        query=payload.query,
        response=raw,
        confidence=parsed["confidence"],
        sources_json=json.dumps(contexts),
    )
    db.add(message)
    db.commit()
    db.refresh(message)

    sources = [
        ChatSource(
            test_name=ctx["test_name"],
            run_id=ctx["run_id"],
            status=ctx["status"],
            excerpt=ctx["excerpt"][:300],
        )
        for ctx in contexts
    ]

    return ChatResponse(
        id=message.id,
        query=payload.query,
        root_cause=parsed["root_cause"],
        likely_culprits=parsed["likely_culprits"],
        suggested_fix=parsed["suggested_fix"],
        confidence=parsed["confidence"],
        sources=sources,
        raw_response=raw,
    )


@router.post("/{message_id}/feedback")
def feedback(
    message_id: int,
    payload: FeedbackRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    message = (
        db.query(ChatMessage)
        .filter(ChatMessage.id == message_id, ChatMessage.user_id == current_user.id)
        .first()
    )
    if not message:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat message not found")

    message.helpful = payload.helpful
    db.commit()
    return {"status": "ok"}
