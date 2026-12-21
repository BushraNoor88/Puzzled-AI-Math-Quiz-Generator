# Student feature: share a quiz, students take it online, auto-graded results

This adds a **second human actor** to Puzzled (the Terminal asks for "multiple actors other than admin").

| Actor | What they do |
|---|---|
| **Teacher** (signed in) | generates + saves quizzes, creates a **student link**, sees every student's result and class statistics |
| **Student** (no account needed) | opens the link, enters a name, answers online (with timer if the quiz has a limit), gets an instant graded result with solutions |
| Student (signed in) | same, and the attempt is also saved under **My results** |
| Guest | generates quizzes and exports PDF/DOCX (unchanged) |

## 1. Apply

1. Copy everything from this zip into your project root (replace when asked). Only new/changed files are inside.
2. **Restart the backend** (Ctrl+C, then `uvicorn app.main:app --reload`).
   The two new tables (`quiz_shares`, `attempts`) are created automatically on start. No SQL needed.
   *(If you manage the database with Alembic instead: set `AUTO_CREATE_TABLES=false` and run `alembic upgrade head`.)*
3. `npm run dev` for the frontend (restart it if it was running).

## 2. Try it

1. Sign in, generate a quiz, **Save** it.
2. Dashboard -> **Share** on the quiz card -> **Create student link** -> **Copy**.
3. Open the link in a private/incognito window (no login): enter a name, answer, **Submit answers**. You get the grade, correct answers and solutions.
4. Back as the teacher: Dashboard -> **Results** (or "View results" in the Share dialog): statistics + every student's answers.
5. **Stop sharing** switches the link off immediately (results are kept).

## 3. New API endpoints (all under /api/v1)

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | /quizzes/{id}/share | teacher | create the public link (idempotent, re-activates an old link) |
| GET | /quizzes/{id}/share | teacher | is it shared? |
| DELETE | /quizzes/{id}/share | teacher | stop sharing (204) |
| GET | /quizzes/{id}/attempts | teacher | all submissions + stats (count, average, highest, lowest, pass rate) |
| GET | /quizzes/{id}/attempts/{attempt_id} | teacher | one submission with per-question answers |
| DELETE | /quizzes/{id}/attempts/{attempt_id} | teacher | delete a result (204) |
| GET | /shared/{code} | **public** | the quiz **without answers or solutions** |
| POST | /shared/{code}/attempts | **public** (rate limited) | submit answers -> graded result (201) |
| GET | /attempts/mine | signed-in student | my own history |

Errors: 404 for a wrong/stopped link (and for someone else's quiz), 422 invalid name/answers/unknown question id, 429 too many submissions.

## 4. Business logic worth explaining in the viva (`backend/app/services/grading.py`)

* Grading happens **on the server**; the student's browser never receives the answers before submitting.
* MCQ: the chosen option must equal the correct one. Other questions: case-insensitive, spaces/punctuation ignored,
  **numbers compared numerically** (0.5 = 1/2 = 3/6, "$12" = 12, "45°" = 45, units ignored, 0.01 tolerance for decimals),
  and lists ("8, 3, 5") must match item by item.
* Full marks or zero per question; unanswered = 0; percentage and letter grade (A+ >= 90 ... F < 50).
* Class statistics are computed in the API (average, highest, lowest, pass rate).
* Data: `quiz_shares` (one link per quiz, can be switched off), `attempts` (answers + graded results as JSONB).
  Deleting a quiz deletes its share and attempts; deleting a student account keeps the attempt but anonymises it.

## 5. Tests

```
cd backend && pytest -q       # 62 tests (47 new: grading rules + the whole student flow)
npm test                      # includes tests/take-quiz-page.test.tsx (renders the real student page)
```

## 6. For the Terminal document

* **Actors:** Teacher, Student (and Guest). Do not list Clerk/LLM as actors: they are external systems.
* **New tables:** `quiz_shares`, `attempts` (add them to the ER diagram next to users, quizzes, generation_logs).
* **Screenshots to take:** Share dialog with the link, the student page (intro, questions, result), the teacher Results page, Swagger `/docs` showing the new endpoints, pgAdmin showing `attempts`.
