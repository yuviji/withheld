"""Unit tests for api/planner.py: request signing, data minimisation, caps, cache and Grok's answers. The xAI client and
Redis are stand-ins: no network, no key. Run: uv run --with-requirements requirements.txt --with pytest pytest tests"""

import importlib.util
import json
import pathlib
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

spec = importlib.util.spec_from_file_location("planner", pathlib.Path(__file__).parent.parent / "api" / "planner.py")
planner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(planner)

NOW = 1_796_000_000.0
ENV = {"SH_ID_DEMO_AGENTS": "seed-value", "XAI_API_KEY": "test-key"}
CATALOG = [
    {"sku": "red-ridge", "name": "Ridge Red", "kind": "wine", "colour": "red", "priceCcd": "18", "stock": 4},
    {"sku": "white-lake", "name": "Lake White", "kind": "wine", "colour": "white", "priceCcd": "9.5"},
]
REQUEST = {
    "instruction": "buy a red under 20 CCD", "catalog": CATALOG,
    "limits": {"perPaymentCcd": "25", "perDayCcd": "60", "spentTodayCcd": "0"},
    "owner": {"account": "3So875c1", "dob": "1990"},  # never forwarded
}


class FakeRedis:
    def __init__(self):
        self.data, self.calls = {}, []

    def pipeline(self, cmds):
        self.calls.append(cmds)
        out = []
        for name, key, *args in cmds:
            if name == "GET":
                out.append(self.data.get(key))
            elif name in ("INCR", "INCRBY"):
                self.data[key] = int(self.data.get(key) or 0) + (int(args[0]) if args else 1)
                out.append(self.data[key])
            elif name == "EXPIRE":
                out.append(1)
            elif name == "SET":
                self.data[key] = args[0]
                out.append("OK")
        return out


class FakeChat:
    def __init__(self, owner, answer):
        self.owner, self.answer, self.messages = owner, answer, []

    def append(self, message):
        self.messages.append(message)

    def parse(self, shape):
        if isinstance(self.answer, Exception):
            raise self.answer
        usage = SimpleNamespace(prompt_tokens=200, completion_tokens=30, total_tokens=230)
        return SimpleNamespace(usage=usage), shape.model_validate_json(json.dumps(self.answer))


class FakeClient:
    def __init__(self, answer):
        self.answer, self.created, self.chats = answer, [], []
        self.chat = self

    def create(self, **kwargs):
        self.created.append(kwargs)
        chat = FakeChat(self, self.answer)
        self.chats.append(chat)
        return chat


def signed(payload, env=ENV, ts=None):
    body = json.dumps(payload).encode()
    ts = ts or str(int(NOW * 1000))
    key = planner.planner_key(env)
    return body, {"x-withheld-ts": ts, "x-withheld-sig": planner.signature(key, ts, body)}


def run(payload=REQUEST, env=ENV, answer=None, redis=None, headers=None):
    body, sig = signed(payload, env)
    client = FakeClient(answer if answer is not None else {"items": [{"sku": "red-ridge", "qty": 1}], "refused": None, "why": "The best red under 20."})
    redis = redis if redis is not None else FakeRedis()
    status, out = planner.handle(body, headers or sig, env, now=lambda: NOW, client_factory=lambda key, t: client, redis_factory=lambda e: redis)
    return status, out, client, redis


def test_hkdf_key_matches_node():
    # node -e "crypto.hkdfSync('sha256', Buffer.from('seed-value'), Buffer.alloc(0), 'withheld-planner-hmac-v1', 32)"
    assert planner.planner_key(ENV).hex() == "41d81a8f10efad51fbd5b9f49e239ef1e61474aa8736ef3ff8d311c8c377f299"


def test_plans_with_grok_and_sees_only_instruction_catalog_and_limits():
    status, out, client, redis = run()
    assert status == 200
    assert out["plan"] == {"items": [{"sku": "red-ridge", "qty": 1}], "refused": None, "why": "The best red under 20."}
    assert out["tokens"]["total"] == 230 and out["cached"] is False and out["model"] == planner.DEFAULT_MODEL
    sent = json.loads(client.chats[0].messages[1].content[0].text)
    assert set(sent) == {"instruction", "catalog", "limits"}
    assert set(sent["catalog"][0]) == {"sku", "name", "kind", "colour", "priceCcd"}
    assert "3So875c1" not in json.dumps(sent) and "1990" not in json.dumps(sent)
    assert client.created[0]["max_tokens"] == 300 and client.created[0]["store_messages"] is False
    assert redis.data["withheld:planner:tokens:" + planner.datetime.fromtimestamp(NOW, planner.timezone.utc).strftime("%Y-%m-%d")] == 230


def test_cache_answers_the_same_instruction_without_grok():
    redis = FakeRedis()
    run(redis=redis)
    status, out, client, _ = run(payload={**REQUEST, "instruction": "  Buy a RED under 20 ccd "}, redis=redis)
    assert status == 200 and out["cached"] is True and client.created == []


def test_refuses_unsigned_stale_or_tampered_requests():
    body, sig = signed(REQUEST)
    handle = lambda b, h: planner.handle(b, h, ENV, now=lambda: NOW, client_factory=None, redis_factory=lambda e: FakeRedis())[0]  # noqa: E731
    assert handle(body, {}) == 401
    assert handle(body + b" ", sig) == 401
    assert handle(body, {**sig, "x-withheld-sig": "0" * 64}) == 401
    stale_body, stale = signed(REQUEST, ts=str(int((NOW - 600) * 1000)))
    assert handle(stale_body, stale) == 401
    other = planner.signature(planner.planner_key({"SH_ID_DEMO_AGENTS": "another"}), sig["x-withheld-ts"], body)
    assert handle(body, {**sig, "x-withheld-sig": other}) == 401


def test_no_key_no_store_no_secret_and_bad_input():
    assert run(env={"SH_ID_DEMO_AGENTS": "seed-value"})[0] == 503
    body, sig = signed(REQUEST)
    assert planner.handle(body, sig, ENV, now=lambda: NOW, redis_factory=lambda e: None) == (503, {"code": "no-store"})
    assert planner.handle(body, sig, {"XAI_API_KEY": "k"}, now=lambda: NOW)[0] == 503
    assert run(payload={**REQUEST, "instruction": "x" * 281})[0] == 400
    assert run(payload={**REQUEST, "catalog": []})[0] == 400
    assert run(payload={**REQUEST, "limits": {"perPaymentCcd": "lots"}})[0] == 400
    assert run(payload={**REQUEST, "catalog": [{"sku": "pass-3day", "name": "Rail pass", "kind": "pass", "priceCcd": "15"}]})[0] == 200
    assert run(payload={**REQUEST, "catalog": [{"sku": "x", "name": "y", "kind": "z"}]})[0] == 400


def test_daily_request_and_token_caps():
    redis = FakeRedis()
    env = {**ENV, "XAI_PLANNER_REQUESTS_PER_DAY": "2"}
    assert run(env=env, redis=redis, payload={**REQUEST, "instruction": "buy a red"})[0] == 200
    assert run(env=env, redis=redis, payload={**REQUEST, "instruction": "buy a white"})[0] == 200
    status, out, client, _ = run(env=env, redis=redis, payload={**REQUEST, "instruction": "buy a rose"})
    assert (status, out) == (429, {"code": "cap"}) and client.created == []
    tokens = FakeRedis()
    env = {**ENV, "XAI_PLANNER_TOKENS_PER_DAY": "200"}
    assert run(env=env, redis=tokens, payload={**REQUEST, "instruction": "buy a red"})[0] == 200  # 230 used
    assert run(env=env, redis=tokens, payload={**REQUEST, "instruction": "buy a white"})[0] == 429


def test_grok_errors_and_malformed_answers_are_not_plans():
    assert run(answer=RuntimeError("deadline exceeded"))[:2] == (502, {"code": "upstream"})
    status, out, _, _ = run(answer={"items": [{"sku": "red-ridge"}]})
    assert (status, out) == (502, {"code": "invalid"})


def test_model_is_env_overridable():
    _, out, client, _ = run(env={**ENV, "XAI_PLANNER_MODEL": "grok-4.20-non-reasoning"})
    assert client.created[0]["model"] == "grok-4.20-non-reasoning" and out["model"] == "grok-4.20-non-reasoning"


def test_vercel_handler_over_http(monkeypatch):
    import threading
    import urllib.error
    import urllib.request
    from http.server import HTTPServer

    monkeypatch.setenv("SH_ID_DEMO_AGENTS", "seed-value")
    monkeypatch.delenv("XAI_API_KEY", raising=False)
    server = HTTPServer(("127.0.0.1", 0), planner.handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/api/planner"
    try:
        def post(body, headers):
            req = urllib.request.Request(url, data=body, method="POST", headers={"content-type": "application/json", **headers})
            try:
                with urllib.request.urlopen(req, timeout=5) as res:
                    return res.status, json.loads(res.read())
            except urllib.error.HTTPError as err:
                return err.code, json.loads(err.read())

        assert post(b"{}", {}) == (401, {"code": "unauthorized"})
        body = json.dumps(REQUEST).encode()
        ts = str(int(planner.time.time() * 1000))
        sig = planner.signature(planner.planner_key({"SH_ID_DEMO_AGENTS": "seed-value"}), ts, body)
        assert post(body, {"x-withheld-ts": ts, "x-withheld-sig": sig}) == (503, {"code": "no-key"})
    finally:
        server.shutdown()
