"""API tests for the Student actor: sharing, public quiz, submitting, results."""
from tests.conftest import ALICE, BOB
from tests.test_api import generate, make_quiz


def share(client, quiz_id, headers=ALICE):
    r = client.post(f"/api/v1/quizzes/{quiz_id}/share", headers=headers)
    assert r.status_code == 200, r.text
    return r.json()["share"]["shareCode"]


def solved_answers(client, quiz_id):
    quiz = client.get(f"/api/v1/quizzes/{quiz_id}", headers=ALICE).json()["quiz"]
    return quiz, [{"questionId": q["id"], "answer": q["answer"]} for q in quiz["questions"]]


# --------------------------------------------------------------- sharing (teacher)
def test_share_lifecycle(client):
    quiz = make_quiz(client)
    assert client.get(f"/api/v1/quizzes/{quiz['id']}/share", headers=ALICE).json() == {}  # never shared

    code = share(client, quiz["id"])
    assert len(code) >= 8
    assert client.post(f"/api/v1/quizzes/{quiz['id']}/share", headers=ALICE).json()["share"]["shareCode"] == code  # idempotent

    assert client.get(f"/api/v1/shared/{code}").status_code == 200
    assert client.delete(f"/api/v1/quizzes/{quiz['id']}/share", headers=ALICE).status_code == 204
    assert client.get(f"/api/v1/shared/{code}").status_code == 404  # link stops working
    assert client.get(f"/api/v1/quizzes/{quiz['id']}/share", headers=ALICE).json()["share"]["active"] is False

    assert share(client, quiz["id"]) == code  # re-activating keeps the same link
    assert client.get(f"/api/v1/shared/{code}").status_code == 200


def test_only_owner_can_share_or_see_results(client):
    quiz = make_quiz(client, ALICE)
    base = f"/api/v1/quizzes/{quiz['id']}"
    assert client.post(base + "/share", headers=BOB).status_code == 404
    assert client.delete(base + "/share", headers=BOB).status_code == 404
    assert client.get(base + "/attempts", headers=BOB).status_code == 404
    assert client.post(base + "/share").status_code == 401  # no login at all


# --------------------------------------------------------------- public quiz (student)
def test_student_view_hides_answers_and_solutions(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    r = client.get(f"/api/v1/shared/{code}")  # no login
    assert r.status_code == 200
    shared = r.json()["quiz"]
    assert shared["quizTitle"] == quiz["quizTitle"] and len(shared["questions"]) == len(quiz["questions"])
    for q in shared["questions"]:
        assert "answer" not in q and "solution" not in q
        assert {"id", "question", "marks", "section"} <= q.keys()
    assert "ownerId" not in shared and "seed" not in shared


def test_unknown_link_is_404(client):
    assert client.get("/api/v1/shared/doesnotexist").status_code == 404
    assert client.post("/api/v1/shared/doesnotexist/attempts", json={"studentName": "A", "answers": []}).status_code == 404


# --------------------------------------------------------------- submitting
def test_perfect_attempt_gets_full_marks(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    quiz, answers = solved_answers(client, quiz["id"])

    r = client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "  Sara  ", "answers": answers, "timeTakenSeconds": 300})
    assert r.status_code == 201, r.text
    a = r.json()["attempt"]
    assert a["studentName"] == "Sara"
    assert a["score"] == a["totalMarks"] == quiz["totalMarks"] and a["percentage"] == 100 and a["grade"] == "A+"
    assert a["correctCount"] == a["questionCount"] == len(quiz["questions"])
    assert all(x["correct"] for x in a["results"])
    assert a["results"][0]["solution"]  # solutions are revealed AFTER submitting


def test_empty_attempt_scores_zero(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    a = client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Ali", "answers": []}).json()["attempt"]
    assert a["score"] == 0 and a["percentage"] == 0 and a["grade"] == "F" and not any(r["answered"] for r in a["results"])


def test_partial_attempt(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    quiz, answers = solved_answers(client, quiz["id"])
    answers[0]["answer"] = "definitely wrong 12345"
    a = client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Ali", "answers": answers}).json()["attempt"]
    first = quiz["questions"][0]["marks"]
    assert a["score"] == quiz["totalMarks"] - first and a["correctCount"] == len(answers) - 1
    assert a["results"][0]["correct"] is False and a["results"][0]["marksAwarded"] == 0


def test_submission_validation(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    url = f"/api/v1/shared/{code}/attempts"
    assert client.post(url, json={"studentName": "", "answers": []}).status_code == 422
    assert client.post(url, json={"studentName": "x" * 81, "answers": []}).status_code == 422
    assert client.post(url, json={"studentName": "A"}).status_code == 422
    assert client.post(url, json={"studentName": "A", "answers": [{"questionId": "nope", "answer": "1"}]}).status_code == 422
    assert client.post(url, json={"studentName": "A", "answers": [], "timeTakenSeconds": -5}).status_code == 422


def test_submission_rate_limit(client):
    from app.config import get_settings

    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    for _ in range(get_settings().attempt_rate_limit):
        assert client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "A", "answers": []}).status_code == 201
    r = client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "A", "answers": []})
    assert r.status_code == 429 and "Retry-After" in r.headers


def test_cannot_submit_after_sharing_stopped(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    client.delete(f"/api/v1/quizzes/{quiz['id']}/share", headers=ALICE)
    assert client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "A", "answers": []}).status_code == 404


# --------------------------------------------------------------- results (teacher) + my history (student)
def test_teacher_sees_results_and_stats(client):
    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    quiz, answers = solved_answers(client, quiz["id"])
    client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Top", "answers": answers})
    client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Zero", "answers": []})

    r = client.get(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=ALICE)
    assert r.status_code == 200
    data = r.json()
    assert [a["studentName"] for a in data["attempts"]] == ["Zero", "Top"]  # newest first
    assert "results" not in data["attempts"][0]  # list stays small
    assert data["stats"] == {"count": 2, "averagePercentage": 50.0, "highestPercentage": 100.0, "lowestPercentage": 0.0, "passRate": 50.0}

    detail = client.get(f"/api/v1/quizzes/{quiz['id']}/attempts/{data['attempts'][1]['id']}", headers=ALICE).json()["attempt"]
    assert detail["studentName"] == "Top" and len(detail["results"]) == len(quiz["questions"])

    assert client.delete(f"/api/v1/quizzes/{quiz['id']}/attempts/{detail['id']}", headers=ALICE).status_code == 204
    assert client.get(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=ALICE).json()["stats"]["count"] == 1
    assert client.get(f"/api/v1/quizzes/{quiz['id']}/attempts/{detail['id']}", headers=ALICE).status_code == 404


def test_no_attempts_gives_zero_stats(client):
    quiz = make_quiz(client)
    data = client.get(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=ALICE).json()
    assert data["attempts"] == [] and data["stats"]["count"] == 0 and data["stats"]["passRate"] == 0


def test_signed_in_student_sees_own_history(client):
    quiz = make_quiz(client, ALICE)
    code = share(client, quiz["id"])
    client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Bob", "answers": []}, headers=BOB)
    client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Guest", "answers": []})  # not signed in

    mine = client.get("/api/v1/attempts/mine", headers=BOB).json()["attempts"]
    assert len(mine) == 1 and mine[0]["studentName"] == "Bob" and mine[0]["quizTitle"] == quiz["quizTitle"]
    assert client.get("/api/v1/attempts/mine", headers=ALICE).json()["attempts"] == []
    assert client.get("/api/v1/attempts/mine").status_code == 401


def test_deleting_quiz_removes_share_and_attempts(client):
    from app.database import SessionLocal
    from app.models import Attempt, QuizShare

    quiz = make_quiz(client)
    code = share(client, quiz["id"])
    client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "A", "answers": []})
    client.delete(f"/api/v1/quizzes/{quiz['id']}", headers=ALICE)
    with SessionLocal() as db:
        assert db.query(Attempt).count() == 0 and db.query(QuizShare).count() == 0
    assert client.get(f"/api/v1/shared/{code}").status_code == 404


def test_deleting_student_account_keeps_attempt_anonymised(client):
    from app.database import SessionLocal
    from app.models import Attempt

    quiz = make_quiz(client, ALICE)
    code = share(client, quiz["id"])
    client.post(f"/api/v1/shared/{code}/attempts", json={"studentName": "Bob", "answers": []}, headers=BOB)
    client.delete("/api/v1/users/me", headers=BOB)
    with SessionLocal() as db:
        attempt = db.query(Attempt).one()
        assert attempt.student_user_id is None and attempt.student_name == "Bob"
