from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Environment, EnvironmentVariable
from utils import parse_json_field, serialize_json_field

router = APIRouter(prefix="/api/environments", tags=["environments"])


class VariableOut(BaseModel):
    id: int
    key: str
    value: str
    enabled: bool

    class Config:
        from_attributes = True


class EnvironmentOut(BaseModel):
    id: int
    name: str
    is_active: bool
    variables: list[VariableOut] = Field(default_factory=list)

    class Config:
        from_attributes = True


class VariableIn(BaseModel):
    key: str
    value: str = ""
    enabled: bool = True


class EnvironmentCreate(BaseModel):
    name: str
    variables: list[VariableIn] = Field(default_factory=list)


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = None
    variables: Optional[list[VariableIn]] = None


@router.get("", response_model=list[EnvironmentOut])
def list_environments(db: Session = Depends(get_db)):
    envs = db.query(Environment).order_by(Environment.name).all()
    return [
        EnvironmentOut(
            id=e.id,
            name=e.name,
            is_active=e.is_active,
            variables=[VariableOut.model_validate(v) for v in e.variables],
        )
        for e in envs
    ]


@router.post("", response_model=EnvironmentOut)
def create_environment(payload: EnvironmentCreate, db: Session = Depends(get_db)):
    env = Environment(name=payload.name)
    db.add(env)
    db.flush()
    for var in payload.variables:
        db.add(
            EnvironmentVariable(
                environment_id=env.id,
                key=var.key,
                value=var.value,
                enabled=var.enabled,
            )
        )
    db.commit()
    db.refresh(env)
    return EnvironmentOut(
        id=env.id,
        name=env.name,
        is_active=env.is_active,
        variables=[VariableOut.model_validate(v) for v in env.variables],
    )


@router.put("/{environment_id}", response_model=EnvironmentOut)
def update_environment(environment_id: int, payload: EnvironmentUpdate, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == environment_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    if payload.name is not None:
        env.name = payload.name
    if payload.variables is not None:
        db.query(EnvironmentVariable).filter(EnvironmentVariable.environment_id == environment_id).delete()
        for var in payload.variables:
            db.add(
                EnvironmentVariable(
                    environment_id=environment_id,
                    key=var.key,
                    value=var.value,
                    enabled=var.enabled,
                )
            )
    db.commit()
    db.refresh(env)
    return EnvironmentOut(
        id=env.id,
        name=env.name,
        is_active=env.is_active,
        variables=[VariableOut.model_validate(v) for v in env.variables],
    )


@router.delete("/{environment_id}")
def delete_environment(environment_id: int, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == environment_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    db.delete(env)
    db.commit()
    return {"ok": True}


@router.post("/deactivate")
def deactivate_environments(db: Session = Depends(get_db)):
    db.query(Environment).update({Environment.is_active: False})
    db.commit()
    return {"ok": True}


@router.post("/{environment_id}/activate")
def activate_environment(environment_id: int, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(Environment.id == environment_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    db.query(Environment).update({Environment.is_active: False})
    env.is_active = True
    db.commit()
    return {"ok": True, "active_id": environment_id}
