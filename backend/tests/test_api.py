"""API tests: run with  `pytest -q`  inside the backend folder."""
from tests.conftest import ALICE, BOB, SETTINGS


def generate(client, headers=None, **overrides):
    return client.post("/api/v1/generations", json={"settings": {**SETTINGS, **overrides}}, headers=headers or {})


def test_health(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200 and r.json() == {"status": "ok", "database": "up"}


# ------------------------------------------------------------- generation
def test_guest_can_generate_quiz(client):
    r = generate(client)
    assert r.status_code == 201
    quiz = r.json()["quiz"]
    assert quiz["ownerId"] == "anonymous"
    assert len(quiz["questions"]) == 10
    assert quiz["totalMarks"] == sum(q["marks"] for q in quiz["questions"])
    assert quiz["questions"][-1]["section"] == "Bonus Question"
    assert {"quizTitle", "estimatedTotalTime", "pdfTemplate", "seed"} <= quiz.keys()  # camelCase contract


def test_generate_signed_in_sets_owner(client):
    assert generate(client, ALICE).json()["quiz"]["ownerId"] == "user_alice"


def test_generation_is_logged(client):
    from app.database import SessionLocal
    from app.models import GenerationLog

    generate(client, ALICE)
    with SessionLocal() as db:
        log = db.query(GenerationLog).one()
        assert log.succeeded and log.provider == "mock" and log.user_id is not None


def test_generate_rejects_empty_categories(client):
    r = generate(client, categories=[])
    assert r.status_code == 422 and "categories" in r.json()["error"]


def test_generate_rejects_bad_enum_and_question_count(client):
    assert generate(client, difficulty="Impossible").status_code == 422
    assert generate(client, numQuestions=7).status_code == 422


def test_generate_rate_limit(client):
    from app.config import get_settings

    limit = get_settings().generate_rate_limit
    for _ in range(limit):
        assert generate(client, numQuestions=5).status_code == 201
    r = generate(client, numQuestions=5)
    assert r.status_code == 429 and "Retry-After" in r.headers and "error" in r.json()


# ------------------------------------------------------------- quizzes CRUD
def make_quiz(client, headers=ALICE):
    quiz = generate(client, headers).json()["quiz"]
    r = client.put(f"/api/v1/quizzes/{quiz['id']}", json=quiz, headers=headers)
    assert r.status_code == 200, r.text
    return r.json()["quiz"]


def test_requires_auth(client):
    assert client.get("/api/v1/quizzes").status_code == 401
    assert client.put("/api/v1/quizzes/x", json={}).status_code == 401


def test_save_list_get_update_delete(client):
    saved = make_quiz(client)
    assert saved["ownerId"] == "user_alice"

    listing = client.get("/api/v1/quizzes", headers=ALICE).json()
    assert listing["total"] == 1 and listing["quizzes"][0]["id"] == saved["id"]

    got = client.get(f"/api/v1/quizzes/{saved['id']}", headers=ALICE)
    assert got.status_code == 200 and got.json()["quiz"]["quizTitle"] == saved["quizTitle"]

    saved["quizTitle"] = "Edited title"
    saved["questions"][0]["marks"] = 10
    upd = client.put(f"/api/v1/quizzes/{saved['id']}", json=saved, headers=ALICE).json()["quiz"]
    assert upd["quizTitle"] == "Edited title"
    assert upd["totalMarks"] == sum(q["marks"] for q in saved["questions"])  # recalculated by the server
    assert client.get("/api/v1/quizzes", headers=ALICE).json()["total"] == 1  # upsert, not insert

    assert client.delete(f"/api/v1/quizzes/{saved['id']}", headers=ALICE).status_code == 204
    assert client.get(f"/api/v1/quizzes/{saved['id']}", headers=ALICE).status_code == 404


def test_search_and_filter(client):
    make_quiz(client)
    assert client.get("/api/v1/quizzes?difficulty=Medium", headers=ALICE).json()["total"] == 1
    assert client.get("/api/v1/quizzes?difficulty=Hard", headers=ALICE).json()["total"] == 0
    assert client.get("/api/v1/quizzes?q=zzzzzz", headers=ALICE).json()["total"] == 0


def test_user_cannot_touch_someone_elses_quiz(client):
    saved = make_quiz(client, ALICE)
    url = f"/api/v1/quizzes/{saved['id']}"
    assert client.get(url, headers=BOB).status_code == 404
    assert client.delete(url, headers=BOB).status_code == 404
    assert client.post(url + "/duplicate", headers=BOB).status_code == 404
    assert client.put(url, json=saved, headers=BOB).status_code == 404  # cannot overwrite via PUT either
    assert client.get("/api/v1/quizzes", headers=BOB).json()["total"] == 0
    assert client.get(url, headers=ALICE).status_code == 200  # still intact


def test_duplicate(client):
    saved = make_quiz(client)
    r = client.post(f"/api/v1/quizzes/{saved['id']}/duplicate", headers=ALICE)
    assert r.status_code == 201
    copy = r.json()["quiz"]
    assert copy["id"] != saved["id"] and copy["quizTitle"] == saved["quizTitle"] + " (Copy)"
    assert client.get("/api/v1/quizzes", headers=ALICE).json()["total"] == 2


def test_create_conflict_and_validation(client):
    saved = make_quiz(client)
    assert client.post("/api/v1/quizzes", json=saved, headers=ALICE).status_code == 409
    bad = {**saved, "questions": []}
    assert client.put(f"/api/v1/quizzes/{saved['id']}", json=bad, headers=ALICE).status_code == 422
    bad = {**saved, "difficulty": "Nope"}
    assert client.put(f"/api/v1/quizzes/{saved['id']}", json=bad, headers=ALICE).status_code == 422


def test_ownerid_in_body_is_ignored(client):
    quiz = generate(client, ALICE).json()["quiz"]
    quiz["ownerId"] = "user_bob"  # attacker tries to assign the quiz to someone else
    saved = client.put(f"/api/v1/quizzes/{quiz['id']}", json=quiz, headers=ALICE).json()["quiz"]
    assert saved["ownerId"] == "user_alice"


# ------------------------------------------------------------- users
def test_profile_read_update_delete(client):
    me = client.get("/api/v1/users/me", headers=ALICE).json()
    assert me["clerkId"] == "user_alice" and me["role"] == "USER" and me["preferredDifficulty"] == "Medium"

    upd = client.patch("/api/v1/users/me", json={"institution": "COMSATS", "preferredDifficulty": "Hard"}, headers=ALICE)
    assert upd.status_code == 200 and upd.json()["institution"] == "COMSATS"
    assert client.patch("/api/v1/users/me", json={"theme": "Neon"}, headers=ALICE).status_code == 422

    make_quiz(client)
    assert client.delete("/api/v1/users/me", headers=ALICE).status_code == 204
    from app.database import SessionLocal
    from app.models import Quiz

    with SessionLocal() as db:
        assert db.query(Quiz).count() == 0  # cascade delete
