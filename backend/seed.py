import json

from sqlalchemy.orm import Session

from models import Collection, Environment, EnvironmentVariable, Folder, HistoryEntry, SavedRequest
from utils import serialize_json_field


def seed_database(db: Session) -> None:
    if db.query(Collection).count() > 0:
        return

    # Environments
    dev_env = Environment(name="Development", is_active=True)
    prod_env = Environment(name="Production", is_active=False)
    db.add_all([dev_env, prod_env])
    db.flush()

    db.add_all(
        [
            EnvironmentVariable(environment_id=dev_env.id, key="base_url", value="https://jsonplaceholder.typicode.com"),
            EnvironmentVariable(environment_id=dev_env.id, key="api_key", value="dev-key-12345"),
            EnvironmentVariable(environment_id=prod_env.id, key="base_url", value="https://httpbin.org"),
            EnvironmentVariable(environment_id=prod_env.id, key="api_key", value="prod-key-67890"),
        ]
    )

    # Collections
    json_api = Collection(
        name="JSONPlaceholder API",
        description="Sample requests against JSONPlaceholder public API",
    )
    httpbin = Collection(
        name="HTTPBin Tests",
        description="Common HTTP testing endpoints via httpbin.org",
    )
    db.add_all([json_api, httpbin])
    db.flush()

    users_folder = Folder(collection_id=json_api.id, name="Users")
    posts_folder = Folder(collection_id=json_api.id, name="Posts")
    db.add_all([users_folder, posts_folder])
    db.flush()

    db.add_all(
        [
            SavedRequest(
                collection_id=json_api.id,
                name="Get All Users",
                method="GET",
                url="{{base_url}}/users",
                headers=serialize_json_field([{"key": "Accept", "value": "application/json", "enabled": True}]),
                query_params=serialize_json_field([]),
                body_type="none",
                body="",
                auth_type="none",
                auth=serialize_json_field({}),
            ),
            SavedRequest(
                collection_id=json_api.id,
                folder_id=users_folder.id,
                name="Get User by ID",
                method="GET",
                url="{{base_url}}/users/1",
                headers=serialize_json_field([]),
                query_params=serialize_json_field([]),
                body_type="none",
                body="",
                auth_type="none",
                auth=serialize_json_field({}),
            ),
            SavedRequest(
                collection_id=json_api.id,
                folder_id=posts_folder.id,
                name="Create Post",
                method="POST",
                url="{{base_url}}/posts",
                headers=serialize_json_field([{"key": "Content-Type", "value": "application/json", "enabled": True}]),
                query_params=serialize_json_field([]),
                body_type="raw",
                body=json.dumps({"title": "Hello Postman", "body": "Test post", "userId": 1}),
                auth_type="none",
                auth=serialize_json_field({}),
            ),
            SavedRequest(
                collection_id=httpbin.id,
                name="GET with Query Params",
                method="GET",
                url="{{base_url}}/get",
                headers=serialize_json_field([]),
                query_params=serialize_json_field(
                    [{"key": "foo", "value": "bar", "enabled": True}, {"key": "key", "value": "{{api_key}}", "enabled": True}]
                ),
                body_type="none",
                body="",
                auth_type="none",
                auth=serialize_json_field({}),
            ),
            SavedRequest(
                collection_id=httpbin.id,
                name="Bearer Auth Test",
                method="GET",
                url="{{base_url}}/bearer",
                headers=serialize_json_field([]),
                query_params=serialize_json_field([]),
                body_type="none",
                body="",
                auth_type="bearer",
                auth=serialize_json_field({"type": "bearer", "token": "{{api_key}}"}),
            ),
        ]
    )

    # Sample history
    db.add_all(
        [
            HistoryEntry(
                method="GET",
                url="{{base_url}}/users/1",
                headers=serialize_json_field([]),
                query_params=serialize_json_field([]),
                body_type="none",
                body="",
                auth_type="none",
                auth=serialize_json_field({}),
                response_status=200,
                response_headers=serialize_json_field({"content-type": "application/json"}),
                response_body=json.dumps({"id": 1, "name": "Leanne Graham"}),
                response_time_ms=245,
                response_size=128,
            ),
            HistoryEntry(
                method="GET",
                url="{{base_url}}/get?foo=bar",
                headers=serialize_json_field([]),
                query_params=serialize_json_field([{"key": "foo", "value": "bar", "enabled": True}]),
                body_type="none",
                body="",
                auth_type="none",
                auth=serialize_json_field({}),
                response_status=200,
                response_headers=serialize_json_field({"content-type": "application/json"}),
                response_body=json.dumps({"args": {"foo": "bar"}}),
                response_time_ms=312,
                response_size=96,
            ),
        ]
    )

    db.commit()
