from typing import List, Optional, Tuple
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.session import get_db
from app.models.user import User
from app.models.quiz import Quiz
from app.models.question import Question
from app.models.quiz_attempt import QuizAttempt
from app.models.xp_transaction import XPTransaction
from app.models.session import EventSession
from app.models.attendance import Attendance
from app.schemas.quiz import (
    QuizSummary,
    QuizDetail,
    QuestionRead,
    QuizSubmission,
    QuizResultResponse,
)
from app.api.deps import get_current_user
from app.api.v1.endpoints.sessions import get_optional_user
from app.core.gamification_config import calculate_character_stage, is_session_started
from app.core.config import settings

router = APIRouter()

RETAKE_COOLDOWN_HOURS = 24


def _get_retake_cooldown(latest_attempt: Optional[QuizAttempt]) -> Tuple[bool, Optional[datetime], int]:
    """Return (is_in_cooldown, retake_available_at, remaining_seconds) for a 24h retake limit."""
    if not latest_attempt or not latest_attempt.completed_at:
        return False, None, 0
    completed_at = latest_attempt.completed_at
    if completed_at.tzinfo is None:
        completed_at = completed_at.replace(tzinfo=timezone.utc)
    next_allowed = completed_at + timedelta(hours=RETAKE_COOLDOWN_HOURS)
    now = datetime.now(timezone.utc)
    if now < next_allowed:
        remaining = int((next_allowed - now).total_seconds())
        return True, next_allowed, max(1, remaining)
    return False, None, 0


def _get_quiz_lock_status(
    db: Session,
    quiz: Quiz,
    current_user: Optional[User],
    sessions_map: Optional[dict] = None,
    attended_session_ids: Optional[set] = None,
) -> tuple[bool, Optional[str]]:
    """Determine if a quiz is locked for the current user (Admins are never locked)."""
    if current_user and current_user.role == "ADMIN":
        return False, None

    if not quiz.session_id:
        return False, None

    session_obj = (
        sessions_map.get(quiz.session_id)
        if sessions_map is not None
        else db.query(EventSession).filter(EventSession.id == quiz.session_id).first()
    )
    if session_obj and not is_session_started(session_obj):
        return True, "Locked until event starts"

    if current_user:
        if attended_session_ids is not None:
            has_attended = quiz.session_id in attended_session_ids
        else:
            has_attended = (
                db.query(Attendance)
                .filter(
                    Attendance.user_id == current_user.id,
                    Attendance.session_id == quiz.session_id,
                )
                .first()
                is not None
            )
        if not has_attended:
            return True, "Mark attendance ('I Participated') first to unlock"

    return False, None


@router.get("", response_model=List[QuizSummary])
def get_quizzes(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """
    List all active quizzes.
    If authenticated, enriches each quiz with the student's attempt status, score, and earned XP.
    """
    quizzes = (
        db.query(Quiz)
        .filter(Quiz.is_active == True)
        .order_by(Quiz.created_at.asc())
        .all()
    )

    sessions_map = {s.id: s for s in db.query(EventSession).all()}
    attended_session_ids = set()
    user_attempts = {}
    if current_user:
        attended_session_ids = {
            att.session_id
            for att in db.query(Attendance.session_id)
            .filter(Attendance.user_id == current_user.id)
            .all()
        }
        attempts = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == current_user.id)
            .order_by(QuizAttempt.xp_awarded.desc(), QuizAttempt.score.desc())
            .all()
        )
        for att in attempts:
            if att.quiz_id not in user_attempts:
                user_attempts[att.quiz_id] = att

    latest_attempts = {}
    if current_user:
        ordered_latest = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == current_user.id)
            .order_by(QuizAttempt.completed_at.desc())
            .all()
        )
        for att in ordered_latest:
            if att.quiz_id not in latest_attempts:
                latest_attempts[att.quiz_id] = att

    results = []
    for q in quizzes:
        q_count = db.query(Question).filter(Question.quiz_id == q.id).count()
        att = user_attempts.get(q.id)
        latest_att = latest_attempts.get(q.id)
        _, retake_available_at, cooldown_secs = (
            _get_retake_cooldown(latest_att) if q.allow_retakes else (False, None, 0)
        )
        is_locked, lock_reason = _get_quiz_lock_status(
            db, q, current_user, sessions_map=sessions_map, attended_session_ids=attended_session_ids
        )

        results.append({
            "id": q.id,
            "session_id": q.session_id,
            "title": q.title,
            "description": q.description,
            "xp_reward": q.xp_reward,
            "pass_percentage": q.pass_percentage,
            "total_questions": q_count,
            "is_completed": att is not None,
            "user_score": att.score if att else None,
            "user_percentage": att.percentage if att else None,
            "has_passed": att.passed if att else False,
            "xp_earned": att.xp_awarded if att else 0,
            "is_locked": is_locked,
            "lock_reason": lock_reason,
            "retake_available_at": retake_available_at,
            "retake_cooldown_seconds": cooldown_secs,
        })

    return results


@router.get("/{quiz_id}", response_model=QuizDetail)
def get_quiz_detail(
    quiz_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """
    Retrieve quiz questions for the quiz player.
    Crucial Security: `correct_option_index` is strictly omitted from the QuestionRead response schema.
    """
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.is_active == True).first()
    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found or is currently inactive."
        )

    is_locked, lock_reason = _get_quiz_lock_status(db, quiz, current_user)
    if is_locked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=lock_reason or "This quiz is currently locked."
        )

    questions = (
        db.query(Question)
        .filter(Question.quiz_id == quiz_id)
        .order_by(Question.order_index.asc())
        .all()
    )

    att = None
    latest_att = None
    if current_user:
        att = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == current_user.id, QuizAttempt.quiz_id == quiz_id)
            .order_by(QuizAttempt.xp_awarded.desc(), QuizAttempt.score.desc())
            .first()
        )
        latest_att = (
            db.query(QuizAttempt)
            .filter(QuizAttempt.user_id == current_user.id, QuizAttempt.quiz_id == quiz_id)
            .order_by(QuizAttempt.completed_at.desc())
            .first()
        )

    _, retake_available_at, cooldown_secs = (
        _get_retake_cooldown(latest_att) if quiz.allow_retakes else (False, None, 0)
    )

    question_reads = [
        QuestionRead(
            id=q.id,
            quiz_id=q.quiz_id,
            question_text=q.question_text,
            options=q.options,
            order_index=q.order_index,
        )
        for q in questions
    ]

    return {
        "id": quiz.id,
        "session_id": quiz.session_id,
        "title": quiz.title,
        "description": quiz.description,
        "xp_reward": quiz.xp_reward,
        "pass_percentage": quiz.pass_percentage,
        "total_questions": len(question_reads),
        "is_completed": att is not None,
        "user_score": att.score if att else None,
        "user_percentage": att.percentage if att else None,
        "has_passed": att.passed if att else False,
        "xp_earned": att.xp_awarded if att else 0,
        "retake_available_at": retake_available_at,
        "retake_cooldown_seconds": cooldown_secs,
        "questions": question_reads,
    }


@router.post("/{quiz_id}/submit", response_model=QuizResultResponse)
def submit_quiz(
    quiz_id: str,
    submission: QuizSubmission,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Submit quiz answers, score server-side, evaluate pass status, and award XP atomically.
    """
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.is_active == True).first()
    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found."
        )

    # 0. Reject administrator quiz submissions
    if current_user.role == "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrator accounts cannot submit quizzes or gain student XP."
        )

    # 0b. Enforce event started & attendance lock
    is_locked, lock_reason = _get_quiz_lock_status(db, quiz, current_user)
    if is_locked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=lock_reason or "This quiz is currently locked."
        )

    # Check if student already completed this quiz (retakes prohibited or 24-hour cooldown active)
    existing_attempt = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id, QuizAttempt.quiz_id == quiz_id)
        .order_by(QuizAttempt.completed_at.desc())
        .first()
    )

    if existing_attempt and not quiz.allow_retakes:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"You have already completed '{quiz.title}'. Retakes are not allowed."
        )

    if existing_attempt and quiz.allow_retakes:
        in_cooldown, _, remaining_secs = _get_retake_cooldown(existing_attempt)
        if in_cooldown:
            hours = remaining_secs // 3600
            mins = (remaining_secs % 3600) // 60
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Retake cooldown active. You can retake '{quiz.title}' in {hours}h {mins}m (once per 24 hours)."
            )

    # Load all questions to grade on server
    questions = (
        db.query(Question)
        .filter(Question.quiz_id == quiz_id)
        .order_by(Question.order_index.asc())
        .all()
    )
    total_questions = len(questions)

    if total_questions == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This quiz has no questions configured."
        )

    # Server-side score calculation & per-question review
    correct_count = 0
    question_results = []
    for q in questions:
        student_choice = submission.answers.get(q.id)
        is_correct = student_choice is not None and student_choice == q.correct_option_index
        if is_correct:
            correct_count += 1
        question_results.append({
            "question_id": q.id,
            "question_text": q.question_text,
            "options": q.options,
            "selected_option_index": student_choice,
            "correct_option_index": q.correct_option_index,
            "is_correct": is_correct,
        })

    percentage = round((correct_count / total_questions) * 100.0, 1)
    passed = percentage >= quiz.pass_percentage

    # Proportional score-based XP (e.g. 10 MCQs x 7 XP = 70 XP total)
    current_earned_xp = int(round((correct_count / total_questions) * quiz.xp_reward)) if passed else 0

    # User's prior maximum XP awarded on this quiz (or session)
    prior_max_xp = (
        db.query(func.max(QuizAttempt.xp_awarded))
        .join(Quiz, Quiz.id == QuizAttempt.quiz_id)
        .filter(
            QuizAttempt.user_id == current_user.id,
            (Quiz.id == quiz.id) | (Quiz.session_id == quiz.session_id)
        )
        .scalar()
        or 0
    )

    # Incremental XP award (strictly adds ONLY the higher score difference on retake!)
    xp_to_award = max(0, current_earned_xp - prior_max_xp)

    now_utc = datetime.now(timezone.utc)

    try:
        # 1. Record Quiz Attempt with earned XP on this attempt
        attempt = QuizAttempt(
            user_id=current_user.id,
            quiz_id=quiz.id,
            score=correct_count,
            total_questions=total_questions,
            percentage=percentage,
            passed=passed,
            xp_awarded=current_earned_xp,
            completed_at=now_utc,
        )
        db.add(attempt)
        db.flush()

        # 2. If incremental XP awarded, create XPTransaction and increment User total_xp
        previous_stage = current_user.character_stage
        has_evolved = False

        if xp_to_award > 0:
            xp_tx = XPTransaction(
                user_id=current_user.id,
                amount=xp_to_award,
                source_type="QUIZ",
                reference_id=quiz.id,
                description=f"Quiz '{quiz.title}': {correct_count}/{total_questions} ({percentage}%), +{xp_to_award} XP",
                created_at=now_utc,
            )
            db.add(xp_tx)

            current_user.total_xp += xp_to_award

            # Recalculate Character Stage
            stage_info = calculate_character_stage(
                current_xp=current_user.total_xp,
                total_possible_xp=settings.TOTAL_POSSIBLE_XP
            )
            new_stage = stage_info["current_stage"].value if hasattr(stage_info["current_stage"], "value") else str(stage_info["current_stage"])
            has_evolved = new_stage != previous_stage
            if has_evolved:
                current_user.character_stage = new_stage

        db.commit()
        db.refresh(current_user)

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to submit quiz: {str(e)}"
        )

    # Character and cert status
    user_stage_info = calculate_character_stage(
        current_xp=current_user.total_xp,
        total_possible_xp=settings.TOTAL_POSSIBLE_XP
    )

    if passed:
        message = f"Congratulations! You scored {correct_count}/{total_questions} ({percentage}%) and earned +{xp_to_award} XP!"
    else:
        message = f"You scored {correct_count}/{total_questions} ({percentage}%). The passing threshold is {quiz.pass_percentage}%. Keep learning!"

    return {
        "quiz_id": quiz.id,
        "quiz_title": quiz.title,
        "score": correct_count,
        "total_questions": total_questions,
        "percentage": percentage,
        "passed": passed,
        "pass_percentage": quiz.pass_percentage,
        "xp_awarded": xp_to_award,
        "new_total_xp": current_user.total_xp,
        "character_stage": current_user.character_stage,
        "has_evolved": has_evolved,
        "is_certificate_eligible": user_stage_info["is_certificate_eligible"],
        "message": message,
        "attempt_id": attempt.id,
        "question_results": [],
    }

