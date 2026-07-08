from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import HistoryEntry
from utils import parse_json_field

router = APIRouter(prefix="/api/history", tags=["history"])


class HistoryOut(BaseModel):
    id: int
    method: str
    url: str
    headers: list = Field(default_factory=list)
    query_params: list = Field(default_factory=list)
    body_type: str
    body: str
    auth_type: str
    auth: dict = Field(default_factory=dict)
    response_status: Optional[int] = None
    response_headers: dict = Field(default_factory=dict)
    response_body: str = ""
    response_time_ms: Optional[int] = None
    response_size: Optional[int] = None
    error: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True


def serialize_history(entry: HistoryEntry) -> HistoryOut:
    return HistoryOut(
        id=entry.id,
        method=entry.method,
        url=entry.url,
        headers=parse_json_field(entry.headers, []),
        query_params=parse_json_field(entry.query_params, []),
        body_type=entry.body_type,
        body=entry.body,
        auth_type=entry.auth_type,
        auth=parse_json_field(entry.auth, {}),
        response_status=entry.response_status,
        response_headers=parse_json_field(entry.response_headers, {}),
        response_body=entry.response_body or "",
        response_time_ms=entry.response_time_ms,
        response_size=entry.response_size,
        error=entry.error,
        created_at=entry.created_at.isoformat() if entry.created_at else "",
    )


@router.get("", response_model=list[HistoryOut])
def list_history(
    search: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(HistoryEntry).order_by(HistoryEntry.created_at.desc())
    if search:
        query = query.filter(HistoryEntry.url.ilike(f"%{search}%"))
    entries = query.limit(limit).all()
    return [serialize_history(e) for e in entries]


@router.get("/{history_id}", response_model=HistoryOut)
def get_history(history_id: int, db: Session = Depends(get_db)):
    entry = db.query(HistoryEntry).filter(HistoryEntry.id == history_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="History entry not found")
    return serialize_history(entry)


@router.delete("/{history_id}")
def delete_history(history_id: int, db: Session = Depends(get_db)):
    entry = db.query(HistoryEntry).filter(HistoryEntry.id == history_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="History entry not found")
    db.delete(entry)
    db.commit()
    return {"ok": True}


@router.delete("")
def clear_history(db: Session = Depends(get_db)):
    db.query(HistoryEntry).delete()
    db.commit()
    return {"ok": True}
