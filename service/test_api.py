import json

import api
import httpx
import pytest
from agents import OpenAIResponsesModel
from fastapi.testclient import TestClient
from openai import AsyncOpenAI

data = {"request": "Plan a picnic", "context": [], "today": "2026-05-12", "web": False}
headers = {"Origin": "https://girish400.github.io", "X-Folio": "1"}
answer = {
    "title": "Picnic",
    "body": "Pack lunch",
    "items": ["Apples"],
    "labels": [],
    "reminder": "",
    "trip": None,
    "tasks": [],
}


@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setattr(api, "DB", tmp_path / "usage.db")
    monkeypatch.setattr(api, "key", lambda: "")
    return TestClient(api.app, base_url="http://127.0.0.1:8787")


def test_denied(client):
    assert client.post("/ask", json=data).status_code == 403
    assert (
        client.post(
            "/ask", json=data, headers={**headers, "Origin": "https://example.org"}
        ).status_code
        == 403
    )
    assert client.post("/ask", json=data, headers=headers).status_code == 503
    assert (
        client.post("/ask", json={**data, "request": " "}, headers=headers).status_code
        == 422
    )


def test_agent(client, monkeypatch):
    def reply(req):
        payload = json.loads(req.content)
        assert payload["store"] is False
        assert "Plan a picnic" in str(payload["input"])
        assert payload["text"]["format"]["type"] == "json_schema"
        return httpx.Response(
            200,
            json={
                "id": "resp_test",
                "created_at": 1,
                "object": "response",
                "model": "gpt-4.1-mini",
                "status": "completed",
                "tools": [],
                "parallel_tool_calls": False,
                "tool_choice": "auto",
                "output": [
                    {
                        "type": "message",
                        "id": "msg_1",
                        "status": "completed",
                        "role": "assistant",
                        "content": [
                            {
                                "type": "output_text",
                                "text": json.dumps(answer),
                                "annotations": [],
                            }
                        ],
                    }
                ],
            },
        )

    monkeypatch.setattr(api, "key", lambda: "test")
    monkeypatch.setattr(api, "LIMIT", 1)
    monkeypatch.setattr(
        api,
        "model",
        lambda k: OpenAIResponsesModel(
            "gpt-4.1-mini",
            openai_client=AsyncOpenAI(
                api_key=k,
                http_client=httpx.AsyncClient(transport=httpx.MockTransport(reply)),
            ),
        ),
    )
    res = client.post("/ask", json=data, headers=headers)
    assert res.status_code == 200
    assert res.json()["draft"] == answer
    assert client.post("/ask", json=data, headers=headers).status_code == 429


def test_budget():
    assert api.split_cost("100.00", 4) == "25.00"
