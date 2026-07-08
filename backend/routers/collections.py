from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Collection, Folder, SavedRequest
from utils import parse_json_field, serialize_json_field

router = APIRouter(prefix="/api/collections", tags=["collections"])


class FolderOut(BaseModel):
    id: int
    name: str
    parent_folder_id: Optional[int] = None
    sort_order: int
    requests: list["SavedRequestOut"] = Field(default_factory=list)

    class Config:
        from_attributes = True


class SavedRequestOut(BaseModel):
    id: int
    collection_id: int
    folder_id: Optional[int] = None
    name: str
    method: str
    url: str
    headers: list = Field(default_factory=list)
    query_params: list = Field(default_factory=list)
    body_type: str
    body: str
    auth_type: str
    auth: dict = Field(default_factory=dict)

    class Config:
        from_attributes = True


class CollectionOut(BaseModel):
    id: int
    name: str
    description: str
    folders: list[FolderOut] = Field(default_factory=list)
    requests: list[SavedRequestOut] = Field(default_factory=list)

    class Config:
        from_attributes = True


class CollectionCreate(BaseModel):
    name: str
    description: str = ""


class CollectionUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class FolderCreate(BaseModel):
    name: str
    parent_folder_id: Optional[int] = None


class FolderUpdate(BaseModel):
    name: Optional[str] = None


class SavedRequestCreate(BaseModel):
    name: str
    folder_id: Optional[int] = None
    method: str = "GET"
    url: str = ""
    headers: list = Field(default_factory=list)
    query_params: list = Field(default_factory=list)
    body_type: str = "none"
    body: str = ""
    auth_type: str = "none"
    auth: dict = Field(default_factory=dict)


class SavedRequestUpdate(BaseModel):
    name: Optional[str] = None
    folder_id: Optional[int] = None
    method: Optional[str] = None
    url: Optional[str] = None
    headers: Optional[list] = None
    query_params: Optional[list] = None
    body_type: Optional[str] = None
    body: Optional[str] = None
    auth_type: Optional[str] = None
    auth: Optional[dict] = None


def serialize_request(req: SavedRequest) -> SavedRequestOut:
    return SavedRequestOut(
        id=req.id,
        collection_id=req.collection_id,
        folder_id=req.folder_id,
        name=req.name,
        method=req.method,
        url=req.url,
        headers=parse_json_field(req.headers, []),
        query_params=parse_json_field(req.query_params, []),
        body_type=req.body_type,
        body=req.body,
        auth_type=req.auth_type,
        auth=parse_json_field(req.auth, {}),
    )


def serialize_collection(col: Collection) -> CollectionOut:
    root_requests = [r for r in col.requests if r.folder_id is None]
    folders = []
    for folder in col.folders:
        folder_requests = [r for r in col.requests if r.folder_id == folder.id]
        folders.append(
            FolderOut(
                id=folder.id,
                name=folder.name,
                parent_folder_id=folder.parent_folder_id,
                sort_order=folder.sort_order,
                requests=[serialize_request(r) for r in folder_requests],
            )
        )
    return CollectionOut(
        id=col.id,
        name=col.name,
        description=col.description or "",
        folders=folders,
        requests=[serialize_request(r) for r in root_requests],
    )


@router.get("", response_model=list[CollectionOut])
def list_collections(db: Session = Depends(get_db)):
    collections = db.query(Collection).order_by(Collection.name).all()
    return [serialize_collection(col) for col in collections]


@router.post("", response_model=CollectionOut)
def create_collection(payload: CollectionCreate, db: Session = Depends(get_db)):
    col = Collection(name=payload.name, description=payload.description)
    db.add(col)
    db.commit()
    db.refresh(col)
    return serialize_collection(col)


@router.put("/{collection_id}", response_model=CollectionOut)
def update_collection(collection_id: int, payload: CollectionUpdate, db: Session = Depends(get_db)):
    col = db.query(Collection).filter(Collection.id == collection_id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    if payload.name is not None:
        col.name = payload.name
    if payload.description is not None:
        col.description = payload.description
    col.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(col)
    return serialize_collection(col)


@router.delete("/{collection_id}")
def delete_collection(collection_id: int, db: Session = Depends(get_db)):
    col = db.query(Collection).filter(Collection.id == collection_id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    db.delete(col)
    db.commit()
    return {"ok": True}


@router.post("/{collection_id}/folders", response_model=FolderOut)
def create_folder(collection_id: int, payload: FolderCreate, db: Session = Depends(get_db)):
    col = db.query(Collection).filter(Collection.id == collection_id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    folder = Folder(
        collection_id=collection_id,
        name=payload.name,
        parent_folder_id=payload.parent_folder_id,
    )
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return FolderOut.model_validate(folder)


@router.put("/folders/{folder_id}", response_model=FolderOut)
def update_folder(folder_id: int, payload: FolderUpdate, db: Session = Depends(get_db)):
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    if payload.name is not None:
        folder.name = payload.name
    db.commit()
    db.refresh(folder)
    return FolderOut.model_validate(folder)


@router.delete("/folders/{folder_id}")
def delete_folder(folder_id: int, db: Session = Depends(get_db)):
    folder = db.query(Folder).filter(Folder.id == folder_id).first()
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    db.delete(folder)
    db.commit()
    return {"ok": True}


@router.post("/{collection_id}/requests", response_model=SavedRequestOut)
def create_request(collection_id: int, payload: SavedRequestCreate, db: Session = Depends(get_db)):
    col = db.query(Collection).filter(Collection.id == collection_id).first()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    req = SavedRequest(
        collection_id=collection_id,
        folder_id=payload.folder_id,
        name=payload.name,
        method=payload.method.upper(),
        url=payload.url,
        headers=serialize_json_field(payload.headers),
        query_params=serialize_json_field(payload.query_params),
        body_type=payload.body_type,
        body=payload.body,
        auth_type=payload.auth_type,
        auth=serialize_json_field(payload.auth),
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return serialize_request(req)


@router.put("/requests/{request_id}", response_model=SavedRequestOut)
def update_request(request_id: int, payload: SavedRequestUpdate, db: Session = Depends(get_db)):
    req = db.query(SavedRequest).filter(SavedRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    if payload.name is not None:
        req.name = payload.name
    if payload.folder_id is not None:
        req.folder_id = payload.folder_id
    if payload.method is not None:
        req.method = payload.method.upper()
    if payload.url is not None:
        req.url = payload.url
    if payload.headers is not None:
        req.headers = serialize_json_field(payload.headers)
    if payload.query_params is not None:
        req.query_params = serialize_json_field(payload.query_params)
    if payload.body_type is not None:
        req.body_type = payload.body_type
    if payload.body is not None:
        req.body = payload.body
    if payload.auth_type is not None:
        req.auth_type = payload.auth_type
    if payload.auth is not None:
        req.auth = serialize_json_field(payload.auth)
    req.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(req)
    return serialize_request(req)


@router.delete("/requests/{request_id}")
def delete_request(request_id: int, db: Session = Depends(get_db)):
    req = db.query(SavedRequest).filter(SavedRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    db.delete(req)
    db.commit()
    return {"ok": True}
