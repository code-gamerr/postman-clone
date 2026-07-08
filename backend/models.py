from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from database import Base


class Collection(Base):
    __tablename__ = "collections"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    folders = relationship("Folder", back_populates="collection", cascade="all, delete-orphan")
    requests = relationship("SavedRequest", back_populates="collection", cascade="all, delete-orphan")


class Folder(Base):
    __tablename__ = "folders"

    id = Column(Integer, primary_key=True, index=True)
    collection_id = Column(Integer, ForeignKey("collections.id", ondelete="CASCADE"), nullable=False)
    parent_folder_id = Column(Integer, ForeignKey("folders.id", ondelete="CASCADE"), nullable=True)
    name = Column(String(255), nullable=False)
    sort_order = Column(Integer, default=0)

    collection = relationship("Collection", back_populates="folders")
    parent = relationship("Folder", remote_side=[id], backref="children")
    requests = relationship("SavedRequest", back_populates="folder", cascade="all, delete-orphan")


class SavedRequest(Base):
    __tablename__ = "saved_requests"

    id = Column(Integer, primary_key=True, index=True)
    collection_id = Column(Integer, ForeignKey("collections.id", ondelete="CASCADE"), nullable=False)
    folder_id = Column(Integer, ForeignKey("folders.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(255), nullable=False)
    method = Column(String(20), nullable=False, default="GET")
    url = Column(Text, nullable=False, default="")
    headers = Column(Text, default="[]")
    query_params = Column(Text, default="[]")
    body_type = Column(String(50), default="none")
    body = Column(Text, default="")
    auth_type = Column(String(50), default="none")
    auth = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    collection = relationship("Collection", back_populates="requests")
    folder = relationship("Folder", back_populates="requests")


class Environment(Base):
    __tablename__ = "environments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    variables = relationship("EnvironmentVariable", back_populates="environment", cascade="all, delete-orphan")


class EnvironmentVariable(Base):
    __tablename__ = "environment_variables"

    id = Column(Integer, primary_key=True, index=True)
    environment_id = Column(Integer, ForeignKey("environments.id", ondelete="CASCADE"), nullable=False)
    key = Column(String(255), nullable=False)
    value = Column(Text, default="")
    enabled = Column(Boolean, default=True)

    environment = relationship("Environment", back_populates="variables")


class HistoryEntry(Base):
    __tablename__ = "history"

    id = Column(Integer, primary_key=True, index=True)
    method = Column(String(20), nullable=False)
    url = Column(Text, nullable=False)
    headers = Column(Text, default="[]")
    query_params = Column(Text, default="[]")
    body_type = Column(String(50), default="none")
    body = Column(Text, default="")
    auth_type = Column(String(50), default="none")
    auth = Column(Text, default="{}")
    response_status = Column(Integer, nullable=True)
    response_headers = Column(Text, default="{}")
    response_body = Column(Text, default="")
    response_time_ms = Column(Integer, nullable=True)
    response_size = Column(Integer, nullable=True)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
