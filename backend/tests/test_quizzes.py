import pytest
import uuid
from datetime import date, time, datetime, timedelta, timezone
from fastapi.testclient import TestClient
from app.main import app
from app.db.session import SessionLocal
from app.models.quiz import Quiz
from app.models.question import Question
from app.models.quiz_attempt import QuizAttempt
from app.models.session import EventSession
from app.models.user import User


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def unlocked_quiz_session():
    """Temporarily unlock the first quiz's linked session as started today, then restore."""
    db = SessionLocal()
    quiz = db.query(Quiz).first()
    assert quiz is not None
    quiz_id = quiz.id
    session_id = quiz.session_id
    sess = db.query(EventSession).filter(EventSession.id == session_id).first() if session_id else None
    sess_id = sess.id if sess else None
    orig_date = sess.session_date if sess else None
    orig_start = sess.start_time if sess else None
    if sess:
        sess.session_date = date.today()
        sess.start_time = time(0, 0)
        db.commit()
    db.close()
    try:
        yield quiz_id, session_id
    finally:
        if sess_id:
            db = SessionLocal()
            s_row = db.query(EventSession).filter(EventSession.id == sess_id).first()
            if s_row:
                s_row.session_date = orig_date
                s_row.start_time = orig_start
                db.commit()
            db.close()


def test_quiz_listing_and_anti_cheat(client, unlocked_quiz_session):
    quiz_id, _ = unlocked_quiz_session

    # 1. Test public quiz list
    res = client.get("/api/v1/quizzes")
    assert res.status_code == 200
    quizzes = res.json()
    assert len(quizzes) >= 1
    target = next((q for q in quizzes if q["id"] == quiz_id), None)
    assert target is not None
    assert target["xp_reward"] == 70

    # 2. Test detailed quiz questions - ANTI-CHEAT CHECK
    detail_res = client.get(f"/api/v1/quizzes/{quiz_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert len(detail["questions"]) == 10
    for q in detail["questions"]:
        # Verify that correct_option_index is NOT leaked anywhere in the API
        assert "correct_option_index" not in q
        assert len(q["options"]) == 4


def test_quiz_submission_and_xp_award(client, unlocked_quiz_session):
    quiz_id, session_id = unlocked_quiz_session
    db = SessionLocal()
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    questions = db.query(Question).filter(Question.quiz_id == quiz_id).all()
    # Correct answer mapping for this quiz
    correct_answers = {q.id: q.correct_option_index for q in questions}
    quiz_xp = quiz.xp_reward
    db.close()

    # Register test student
    test_email = f"quizzer_{uuid.uuid4().hex[:8]}@uwu.ac.lk"
    reg_res = client.post("/api/v1/auth/register", json={
        "full_name": "Quiz Master Student",
        "email": test_email,
        "password": "Password123!",
        "university": "Uva Wellassa University"
    })
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Attempt 0: Submitting quiz BEFORE marking attendance must fail with 403
    if session_id:
        locked_sub = client.post(f"/api/v1/quizzes/{quiz_id}/submit", json={"answers": correct_answers}, headers=headers)
        assert locked_sub.status_code == 403
        # Mark attendance first
        att_res = client.post(f"/api/v1/attendance/{session_id}/declare", headers=headers)
        assert att_res.status_code == 200
        base_xp = att_res.json()["new_total_xp"]
    else:
        base_xp = 0

    # Attempt 1: Submit partially correct (5 out of 10 -> 50% pass mark)
    half_answers = dict(list(correct_answers.items())[:5])
    # wrong answers for remaining 5
    for q_id, c_idx in list(correct_answers.items())[5:]:
        half_answers[q_id] = (c_idx + 1) % 4

    sub1_res = client.post(
        f"/api/v1/quizzes/{quiz_id}/submit",
        json={"answers": half_answers},
        headers=headers
    )
    assert sub1_res.status_code == 200
    res1 = sub1_res.json()
    assert res1["passed"] is True
    assert res1["score"] == 5
    assert res1["percentage"] == 50.0
    first_xp = int(quiz_xp * 5 / len(questions))  # 70 * 0.5 = 35 XP
    assert res1["xp_awarded"] == first_xp
    assert res1["new_total_xp"] == base_xp + first_xp

    # Immediate retake must be blocked by 24-hour cooldown (429 Too Many Requests)
    blocked_res = client.post(
        f"/api/v1/quizzes/{quiz_id}/submit",
        json={"answers": correct_answers},
        headers=headers
    )
    assert blocked_res.status_code == 429

    # Backdate previous attempt by 25 hours so 24-hour cooldown has elapsed
    db = SessionLocal()
    prev_att = db.query(QuizAttempt).filter(QuizAttempt.quiz_id == quiz_id).order_by(QuizAttempt.completed_at.desc()).first()
    prev_att.completed_at = datetime.now(timezone.utc) - timedelta(hours=25)
    db.commit()
    db.close()

    # Attempt 2: Try again / Retake after 24h with 100% correct answers -> should award incremental XP
    sub2_res = client.post(
        f"/api/v1/quizzes/{quiz_id}/submit",
        json={"answers": correct_answers},
        headers=headers
    )
    assert sub2_res.status_code == 200
    res2 = sub2_res.json()
    assert res2["passed"] is True
    assert res2["score"] == len(questions)
    assert res2["percentage"] == 100.0
    expected_delta_xp = quiz_xp - first_xp  # 70 - 35 = 35 XP
    assert res2["xp_awarded"] == expected_delta_xp
    assert res2["new_total_xp"] == base_xp + quiz_xp

    # Backdate again by 25 hours for Attempt 3
    db = SessionLocal()
    prev_att2 = db.query(QuizAttempt).filter(QuizAttempt.quiz_id == quiz_id).order_by(QuizAttempt.completed_at.desc()).first()
    prev_att2.completed_at = datetime.now(timezone.utc) - timedelta(hours=25)
    db.commit()
    db.close()

    # Attempt 3: Retake again with 100% -> no additional XP because max is reached
    sub3_res = client.post(
        f"/api/v1/quizzes/{quiz_id}/submit",
        json={"answers": correct_answers},
        headers=headers
    )
    assert sub3_res.status_code == 200
    res3 = sub3_res.json()
    assert res3["xp_awarded"] == 0
    assert res3["new_total_xp"] == base_xp + quiz_xp


def test_quiz_failing_submission_no_xp(client, unlocked_quiz_session):
    quiz_id, session_id = unlocked_quiz_session
    db = SessionLocal()
    questions = db.query(Question).filter(Question.quiz_id == quiz_id).all()
    # Intentionally submit incorrect answers
    wrong_answers = {q.id: (q.correct_option_index + 1) % 4 for q in questions}
    db.close()

    test_email = f"failing_student_{uuid.uuid4().hex[:8]}@uwu.ac.lk"
    reg_res = client.post("/api/v1/auth/register", json={
        "full_name": "Struggling Student",
        "email": test_email,
        "password": "Password123!",
        "university": "Uva Wellassa University"
    })
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    if session_id:
        att_res = client.post(f"/api/v1/attendance/{session_id}/declare", headers=headers)
        assert att_res.status_code == 200
        base_xp = att_res.json()["new_total_xp"]
    else:
        base_xp = 0

    submit_res = client.post(
        f"/api/v1/quizzes/{quiz_id}/submit",
        json={"answers": wrong_answers},
        headers=headers
    )
    assert submit_res.status_code == 200
    result = submit_res.json()
    assert result["passed"] is False
    assert result["xp_awarded"] == 0
    assert result["new_total_xp"] == base_xp

