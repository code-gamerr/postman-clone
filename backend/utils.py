import json
import re
from typing import Any


def parse_json_field(value: str, default: Any = None) -> Any:
    if default is None:
        default = []
    if not value:
        return default
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return default


def serialize_json_field(value: Any) -> str:
    return json.dumps(value)


def resolve_variables(text: str, variables: dict[str, str]) -> str:
    if not text:
        return text

    def replacer(match: re.Match[str]) -> str:
        key = match.group(1).strip()
        return variables.get(key, match.group(0))

    return re.sub(r"\{\{([^}]+)\}\}", replacer, text)


def resolve_key_value_rows(rows: list[dict], variables: dict[str, str]) -> list[dict]:
    resolved = []
    for row in rows:
        resolved.append(
            {
                **row,
                "key": resolve_variables(row.get("key", ""), variables),
                "value": resolve_variables(row.get("value", ""), variables),
            }
        )
    return resolved


def build_url_with_params(base_url: str, query_params: list[dict]) -> str:
    from urllib.parse import urlencode, urlparse, urlunparse, parse_qsl

    enabled = [p for p in query_params if p.get("enabled", True) and p.get("key")]
    if not enabled:
        return base_url

    parsed = urlparse(base_url)
    existing = dict(parse_qsl(parsed.query))
    for param in enabled:
        existing[param["key"]] = param.get("value", "")

    new_query = urlencode(existing)
    return urlunparse(parsed._replace(query=new_query))
