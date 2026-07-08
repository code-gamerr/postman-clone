import json
import time
from typing import Any, Optional

import httpx
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Environment, EnvironmentVariable, HistoryEntry
from script_sandbox import run_script
from utils import (
    build_url_with_params,
    parse_json_field,
    resolve_key_value_rows,
    resolve_variables,
    serialize_json_field,
)

router = APIRouter(prefix="/api/run", tags=["runner"])


class KeyValueRow(BaseModel):
    key: str = ""
    value: str = ""
    enabled: bool = True
    description: str = ""


class AuthConfig(BaseModel):
    type: str = "none"
    token: str = ""
    username: str = ""
    password: str = ""


class TestResult(BaseModel):
    name: str
    passed: bool
    error: Optional[str] = None


class RunRequest(BaseModel):
    method: str = "GET"
    url: str = ""
    headers: list[KeyValueRow] = Field(default_factory=list)
    query_params: list[KeyValueRow] = Field(default_factory=list)
    body_type: str = "none"
    body: str = ""
    auth: AuthConfig = Field(default_factory=AuthConfig)
    environment_id: Optional[int] = None
    save_history: bool = True
    pre_script: str = ""
    test_script: str = ""


class RunResponse(BaseModel):
    status: Optional[int] = None
    headers: dict[str, str] = Field(default_factory=dict)
    body: str = ""
    time_ms: Optional[int] = None
    size: Optional[int] = None
    error: Optional[str] = None
    history_id: Optional[int] = None
    tests: list[TestResult] = Field(default_factory=list)
    logs: list[str] = Field(default_factory=list)


def get_environment_variables(db: Session, environment_id: Optional[int]) -> dict[str, str]:
    if environment_id is None:
        env = db.query(Environment).filter(Environment.is_active == True).first()
    else:
        env = db.query(Environment).filter(Environment.id == environment_id).first()

    if not env:
        return {}

    variables: dict[str, str] = {}
    for var in env.variables:
        if var.enabled and var.key:
            variables[var.key] = var.value
    return variables


def build_auth_headers(auth: AuthConfig, variables: dict[str, str]) -> dict[str, str]:
    auth_type = auth.type
    if auth_type == "bearer":
        token = resolve_variables(auth.token, variables)
        if token:
            return {"Authorization": f"Bearer {token}"}
    elif auth_type == "basic":
        import base64

        username = resolve_variables(auth.username, variables)
        password = resolve_variables(auth.password, variables)
        encoded = base64.b64encode(f"{username}:{password}".encode()).decode()
        return {"Authorization": f"Basic {encoded}"}
    return {}


def build_request_body(body_type: str, body: str, variables: dict[str, str]) -> tuple[Optional[Any], Optional[dict[str, str]]]:
    resolved_body = resolve_variables(body, variables)
    extra_headers: dict[str, str] = {}

    if body_type == "none":
        return None, None
    if body_type == "raw":
        extra_headers["Content-Type"] = "application/json"
        return resolved_body, extra_headers
    if body_type == "form-data":
        data = parse_json_field(resolved_body, [])
        form_data = {
            row["key"]: row.get("value", "")
            for row in data
            if row.get("enabled", True) and row.get("key")
        }
        return form_data, None
    if body_type == "x-www-form-urlencoded":
        data = parse_json_field(resolved_body, [])
        form_data = {
            row["key"]: row.get("value", "")
            for row in data
            if row.get("enabled", True) and row.get("key")
        }
        return form_data, {"Content-Type": "application/x-www-form-urlencoded"}
    return resolved_body, None


def console_to_logs(console: list[dict[str, str]]) -> list[str]:
    return [f"[{entry.get('level', 'log').upper()}] {entry.get('message', '')}" for entry in console]


def apply_script_mutations(
    method: str,
    url: str,
    headers: list[dict[str, Any]],
    body: str,
    variables: dict[str, str],
    mutated: dict[str, Any],
    env_changes: dict[str, str],
) -> tuple[str, str, list[dict[str, Any]], str, dict[str, str]]:
    if env_changes:
        for key, value in env_changes.items():
            if value == "":
                variables.pop(key, None)
            else:
                variables[key] = value

    if "method" in mutated:
        method = str(mutated["method"]).upper()
    if "url" in mutated:
        url = str(mutated["url"])
    if "body" in mutated:
        body = str(mutated["body"])

    return method, url, headers, body, variables


@router.post("", response_model=RunResponse)
async def run_request(payload: RunRequest, db: Session = Depends(get_db)):
    variables = get_environment_variables(db, payload.environment_id)

    method = payload.method.upper()
    url = resolve_variables(payload.url, variables)
    headers = resolve_key_value_rows([h.model_dump() for h in payload.headers], variables)
    query_params = resolve_key_value_rows([p.model_dump() for p in payload.query_params], variables)
    body = resolve_variables(payload.body, variables)

    pre = run_script(
        payload.pre_script,
        "prerequest",
        method=method,
        url=url,
        headers=headers,
        body=body,
        body_type=payload.body_type,
        variables=variables,
    )
    method, url, headers, body, variables = apply_script_mutations(
        method,
        url,
        headers,
        body,
        variables,
        pre.get("mutatedRequest", {}),
        pre.get("environmentChanges", {}),
    )

    final_url = build_url_with_params(url, query_params)
    logs = console_to_logs(pre.get("console", []))
    tests: list[TestResult] = []

    if not final_url or not final_url.startswith(("http://", "https://")):
        error_msg = "Invalid URL. URL must start with http:// or https://"
        history_id = None
        if payload.save_history:
            entry = HistoryEntry(
                method=method,
                url=payload.url,
                headers=serialize_json_field(headers),
                query_params=serialize_json_field(query_params),
                body_type=payload.body_type,
                body=payload.body,
                auth_type=payload.auth.type,
                auth=serialize_json_field(payload.auth.model_dump()),
                error=error_msg,
            )
            db.add(entry)
            db.commit()
            db.refresh(entry)
            history_id = entry.id
        return RunResponse(error=error_msg, history_id=history_id, logs=logs)

    request_headers: dict[str, str] = {}
    for row in headers:
        if row.get("enabled", True) and row.get("key"):
            request_headers[row["key"]] = row.get("value", "")

    auth_headers = build_auth_headers(payload.auth, variables)
    request_headers.update(auth_headers)

    content, extra_headers = build_request_body(payload.body_type, body, variables)
    if extra_headers:
        request_headers.update(extra_headers)

    start = time.perf_counter()
    error_msg: Optional[str] = None
    status: Optional[int] = None
    response_headers: dict[str, str] = {}
    response_body = ""

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            request_kwargs: dict[str, Any] = {"headers": request_headers}

            if content is not None:
                if payload.body_type == "raw":
                    request_kwargs["content"] = content
                elif payload.body_type in ("form-data", "x-www-form-urlencoded"):
                    request_kwargs["data"] = content

            response = await client.request(method, final_url, **request_kwargs)
            status = response.status_code
            response_headers = dict(response.headers)
            response_body = response.text
    except httpx.TimeoutException:
        error_msg = "Request timed out after 30 seconds"
    except httpx.RequestError as exc:
        error_msg = f"Network error: {exc}"
    except Exception as exc:
        error_msg = f"Unexpected error: {exc}"

    elapsed_ms = int((time.perf_counter() - start) * 1000)
    size = len(response_body.encode("utf-8")) if response_body else 0

    test = run_script(
        payload.test_script,
        "test",
        method=method,
        url=url,
        headers=headers,
        body=body,
        body_type=payload.body_type,
        variables=variables,
        response={
            "code": status or 0,
            "statusText": str(status or ""),
            "headers": response_headers,
            "body": response_body,
            "responseTime": elapsed_ms,
            "responseSize": size,
        },
    )
    logs.extend(console_to_logs(test.get("console", [])))
    for item in test.get("tests", []):
        tests.append(TestResult(name=item["name"], passed=item["passed"], error=item.get("error")))

    history_id = None
    if payload.save_history:
        entry = HistoryEntry(
            method=method,
            url=payload.url,
            headers=serialize_json_field(headers),
            query_params=serialize_json_field(query_params),
            body_type=payload.body_type,
            body=payload.body,
            auth_type=payload.auth.type,
            auth=serialize_json_field(payload.auth.model_dump()),
            response_status=status,
            response_headers=serialize_json_field(response_headers),
            response_body=response_body,
            response_time_ms=elapsed_ms,
            response_size=size,
            error=error_msg,
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        history_id = entry.id

    return RunResponse(
        status=status,
        headers=response_headers,
        body=response_body,
        time_ms=elapsed_ms,
        size=size,
        error=error_msg,
        history_id=history_id,
        tests=tests,
        logs=logs,
    )
