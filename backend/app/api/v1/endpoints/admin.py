import io
import csv
from typing import Optional, Dict, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.models.session import EventSession
from app.models.attendance import Attendance
from app.models.quiz import Quiz
from app.models.question import Question
from app.models.quiz_attempt import QuizAttempt
from app.models.certificate import Certificate
from app.api.deps import get_current_admin
from app.core.config import settings
from app.core.security import get_password_hash
from app.core.gamification_config import calculate_character_stage, is_session_started
from app.schemas.admin import (
    AdminStats,
    AdminUserItem,
    AdminUserListResponse,
    AdminUserCreate,
    AdminUserUpdate,
)
from app.schemas.session import SessionCreate, SessionUpdate, SessionRead, SessionReorderRequest
from app.schemas.quiz import (
    QuizCreate,
    QuizUpdate,
    QuizSummary,
    AdminQuizDetail,
    AdminQuestionRead,
    QuestionCreate,
    QuestionRead,
)

router = APIRouter()


@router.get("/stats", response_model=AdminStats)
def get_admin_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Retrieve overarching platform metrics for administrators."""
    cert_threshold = int((settings.CERTIFICATE_THRESHOLD_PERCENT / 100.0) * settings.TOTAL_POSSIBLE_XP)

    total_students = db.query(User).filter(User.role == "STUDENT").count()
    total_sessions = db.query(EventSession).count()
    total_attendance = db.query(Attendance).count()
    total_quizzes = db.query(Quiz).count()
    total_quiz_attempts = db.query(QuizAttempt).count()
    total_certs_claimed = db.query(Certificate).count()
    total_certs_eligible = (
        db.query(User)
        .filter(User.role == "STUDENT", User.total_xp >= cert_threshold)
        .count()
    )

    return AdminStats(
        total_students=total_students,
        total_sessions=total_sessions,
        total_attendance_records=total_attendance,
        total_quizzes=total_quizzes,
        total_quiz_attempts=total_quiz_attempts,
        total_certificates_claimed=total_certs_claimed,
        total_certificates_eligible=total_certs_eligible,
    )


@router.get("/users", response_model=AdminUserListResponse)
def list_students(
    search: Optional[str] = Query(None, max_length=100),
    stage: Optional[str] = Query(None, max_length=50),
    skip: int = Query(0, ge=0),
    limit: int = Query(500, ge=1, le=5000),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """List all registered students with full administrative details and activity metrics."""
    cert_threshold = int((settings.CERTIFICATE_THRESHOLD_PERCENT / 100.0) * settings.TOTAL_POSSIBLE_XP)

    query = db.query(User).filter(User.role == "STUDENT")

    if search and search.strip():
        q = f"%{search.strip().lower()}%"
        query = query.filter(
            func.lower(User.full_name).like(q)
            | func.lower(User.email).like(q)
            | func.lower(User.student_id).like(q)
            | func.lower(User.university).like(q)
        )

    if stage and stage.strip() and stage.strip().lower() != "all":
        query = query.filter(func.lower(User.character_stage) == stage.strip().lower())

    total_count = query.count()
    students = query.order_by(User.created_at.desc()).offset(skip).limit(limit).all()

    # Pre-fetch counts for these students
    user_ids = [s.id for s in students]

    attendance_counts: Dict[str, int] = {}
    if user_ids:
        rows = (
            db.query(Attendance.user_id, func.count(Attendance.id))
            .filter(Attendance.user_id.in_(user_ids))
            .group_by(Attendance.user_id)
            .all()
        )
        attendance_counts = {uid: cnt for uid, cnt in rows}

    quiz_counts: Dict[str, int] = {}
    if user_ids:
        rows = (
            db.query(QuizAttempt.user_id, func.count(func.distinct(QuizAttempt.quiz_id)))
            .filter(QuizAttempt.user_id.in_(user_ids))
            .group_by(QuizAttempt.user_id)
            .all()
        )
        quiz_counts = {uid: cnt for uid, cnt in rows}

    claimed_cert_uids = set()
    if user_ids:
        rows = db.query(Certificate.user_id).filter(Certificate.user_id.in_(user_ids)).all()
        claimed_cert_uids = {uid for (uid,) in rows}

    items = []
    for s in students:
        items.append(
            AdminUserItem(
                id=s.id,
                full_name=s.full_name,
                email=s.email,
                university=s.university,
                student_id=s.student_id,
                role=s.role,
                total_xp=s.total_xp,
                character_stage=s.character_stage,
                is_active=s.is_active,
                created_at=s.created_at,
                sessions_attended=attendance_counts.get(s.id, 0),
                quizzes_completed=quiz_counts.get(s.id, 0),
                certificate_eligible=s.total_xp >= cert_threshold,
                certificate_claimed=s.id in claimed_cert_uids,
            )
        )

    return AdminUserListResponse(total=total_count, users=items)


@router.post("/users", response_model=AdminUserItem, status_code=status.HTTP_201_CREATED)
def create_student(
    student_in: AdminUserCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Enroll a new student operative directly from the administrative dashboard."""
    existing_user = db.query(User).filter(func.lower(User.email) == student_in.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An account with email '{student_in.email}' already exists.",
        )

    target_role = (student_in.role or "STUDENT").strip().upper()
    if target_role not in ("STUDENT", "ADMIN"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role must be either 'STUDENT' or 'ADMIN'.",
        )

    initial_xp = student_in.total_xp or 0
    if target_role == "ADMIN":
        stage_name = "The Vanguard"
    else:
        progression = calculate_character_stage(initial_xp, settings.TOTAL_POSSIBLE_XP)
        stage_name = progression["current_stage"].value

    new_student = User(
        full_name=student_in.full_name.strip(),
        email=student_in.email.strip().lower(),
        password_hash=get_password_hash(student_in.password),
        university=student_in.university.strip() if student_in.university else "Uva Wellassa University",
        student_id=student_in.student_id.strip() if student_in.student_id else None,
        role=target_role,
        total_xp=initial_xp,
        character_stage=stage_name,
        is_active=True,
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)

    cert_threshold = int((settings.CERTIFICATE_THRESHOLD_PERCENT / 100.0) * settings.TOTAL_POSSIBLE_XP)
    return AdminUserItem(
        id=new_student.id,
        full_name=new_student.full_name,
        email=new_student.email,
        university=new_student.university,
        student_id=new_student.student_id,
        role=new_student.role,
        total_xp=new_student.total_xp,
        character_stage=new_student.character_stage,
        is_active=new_student.is_active,
        created_at=new_student.created_at,
        sessions_attended=0,
        quizzes_completed=0,
        certificate_eligible=new_student.total_xp >= cert_threshold,
        certificate_claimed=False,
    )


@router.put("/users/{user_id}", response_model=AdminUserItem)
def update_student(
    user_id: str,
    update_data: AdminUserUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Update student profile, institutional identity, or adjust XP."""
    student = db.query(User).filter(User.id == user_id, User.role == "STUDENT").first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found or is an administrator.",
        )

    if update_data.full_name is not None:
        student.full_name = update_data.full_name.strip()
    if update_data.email is not None:
        target_email = update_data.email.strip().lower()
        if target_email != student.email:
            existing_email = db.query(User).filter(func.lower(User.email) == target_email).first()
            if existing_email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Email '{target_email}' is already in use by another user.",
                )
            student.email = target_email
    if update_data.password is not None and update_data.password.strip():
        student.password_hash = get_password_hash(update_data.password.strip())
    if update_data.student_id is not None:
        student.student_id = update_data.student_id.strip() if update_data.student_id else None
    if update_data.university is not None:
        student.university = update_data.university.strip()
    if update_data.is_active is not None:
        student.is_active = update_data.is_active

    if update_data.total_xp is not None:
        student.total_xp = update_data.total_xp
        # Recalculate stage automatically
        progression = calculate_character_stage(student.total_xp, settings.TOTAL_POSSIBLE_XP)
        student.character_stage = progression["current_stage"].value

    db.commit()
    db.refresh(student)

    # Fetch activity metrics
    cert_threshold = int((settings.CERTIFICATE_THRESHOLD_PERCENT / 100.0) * settings.TOTAL_POSSIBLE_XP)
    sessions_attended = db.query(Attendance).filter(Attendance.user_id == student.id).count()
    quizzes_completed = (
        db.query(func.count(func.distinct(QuizAttempt.quiz_id)))
        .filter(QuizAttempt.user_id == student.id)
        .scalar()
        or 0
    )
    has_cert = db.query(Certificate).filter(Certificate.user_id == student.id).first() is not None

    return AdminUserItem(
        id=student.id,
        full_name=student.full_name,
        email=student.email,
        university=student.university,
        student_id=student.student_id,
        role=student.role,
        total_xp=student.total_xp,
        character_stage=student.character_stage,
        is_active=student.is_active,
        created_at=student.created_at,
        sessions_attended=sessions_attended,
        quizzes_completed=quizzes_completed,
        certificate_eligible=student.total_xp >= cert_threshold,
        certificate_claimed=has_cert,
    )


@router.delete("/users/{user_id}")
def delete_student(
    user_id: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    """Delete a student record or spam user from the database."""
    if user_id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own administrator account.",
        )

    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    if target_user.role == "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete an administrator account.",
        )

    db.delete(target_user)
    db.commit()

    return {"success": True, "message": f"Student '{target_user.full_name}' was successfully removed."}


@router.get("/export/csv")
def export_students_csv(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Export complete student registry with verified metrics as CSV."""
    cert_threshold = int((settings.CERTIFICATE_THRESHOLD_PERCENT / 100.0) * settings.TOTAL_POSSIBLE_XP)
    students = (
        db.query(User)
        .filter(User.role == "STUDENT")
        .order_by(User.total_xp.desc(), User.full_name.asc())
        .all()
    )

    # Aggregates
    att_rows = (
        db.query(Attendance.user_id, func.count(Attendance.id))
        .group_by(Attendance.user_id)
        .all()
    )
    att_dict = {uid: cnt for uid, cnt in att_rows}

    quiz_rows = (
        db.query(QuizAttempt.user_id, func.count(func.distinct(QuizAttempt.quiz_id)))
        .group_by(QuizAttempt.user_id)
        .all()
    )
    quiz_dict = {uid: cnt for uid, cnt in quiz_rows}

    cert_rows = db.query(Certificate.user_id).all()
    cert_set = {uid for (uid,) in cert_rows}

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Student ID",
        "Full Name",
        "Email",
        "University",
        "Total XP",
        "Character Stage",
        "Sessions Attended",
        "Quizzes Completed",
        "Certificate Eligible",
        "Certificate Claimed",
        "Account Status",
        "Registered At",
    ])

    for s in students:
        writer.writerow([
            s.student_id or "N/A",
            s.full_name,
            s.email,
            s.university or "N/A",
            s.total_xp,
            s.character_stage,
            att_dict.get(s.id, 0),
            quiz_dict.get(s.id, 0),
            "YES" if s.total_xp >= cert_threshold else "NO",
            "YES" if s.id in cert_set else "NO",
            "Active" if s.is_active else "Suspended",
            s.created_at.strftime("%Y-%m-%d %H:%M:%S") if s.created_at else "N/A",
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=vision_fusion_2_students_registry.csv"},
    )


def _serialize_session_admin(s: EventSession) -> dict:
    return {
        "id": s.id,
        "title": s.title,
        "description": s.description,
        "session_type": s.session_type,
        "session_date": s.session_date,
        "start_time": s.start_time,
        "end_time": s.end_time,
        "venue": s.venue,
        "meeting_url": s.meeting_url,
        "joining_instructions": s.joining_instructions,
        "xp_reward": s.xp_reward,
        "order_index": s.order_index,
        "is_featured": s.is_featured,
        "is_active": s.is_active,
        "created_at": s.created_at,
        "has_participated": False,
        "declared_at": None,
        "is_locked": not is_session_started(s),
    }


@router.get("/sessions", response_model=List[SessionRead])
def list_all_sessions_admin(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """List all event sessions (including inactive) for administrators."""
    sessions = (
        db.query(EventSession)
        .order_by(EventSession.order_index.asc(), EventSession.session_date.asc(), EventSession.start_time.asc())
        .all()
    )
    return [_serialize_session_admin(s) for s in sessions]


@router.post("/sessions", response_model=SessionRead, status_code=status.HTTP_201_CREATED)
def create_session(
    session_in: SessionCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Create a new event session from the administrative dashboard."""
    session_type = session_in.session_type.strip().upper()
    if session_type not in ("PHYSICAL", "ONLINE"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="session_type must be either 'PHYSICAL' or 'ONLINE'.",
        )

    if session_in.end_time <= session_in.start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End time must be after start time.",
        )

    max_order = db.query(func.max(EventSession.order_index)).scalar()
    next_order = (max_order + 1) if max_order is not None else 0
    assigned_order = session_in.order_index if session_in.order_index > 0 else next_order

    if session_in.is_featured:
        db.query(EventSession).update({EventSession.is_featured: False})

    new_session = EventSession(
        title=session_in.title.strip(),
        description=session_in.description.strip() if session_in.description else None,
        session_type=session_type,
        session_date=session_in.session_date,
        start_time=session_in.start_time,
        end_time=session_in.end_time,
        venue=session_in.venue.strip() if session_in.venue else None,
        meeting_url=session_in.meeting_url.strip() if session_in.meeting_url else None,
        joining_instructions=session_in.joining_instructions.strip() if session_in.joining_instructions else None,
        xp_reward=max(0, session_in.xp_reward),
        order_index=assigned_order,
        is_featured=session_in.is_featured,
        is_active=session_in.is_active,
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return _serialize_session_admin(new_session)


@router.put("/sessions/reorder", response_model=List[SessionRead])
def reorder_sessions(
    reorder_in: SessionReorderRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Persist custom display order for event sessions."""
    all_sessions = {s.id: s for s in db.query(EventSession).all()}
    for idx, sid in enumerate(reorder_in.session_ids):
        if sid in all_sessions:
            all_sessions[sid].order_index = idx
    # Place any sessions omitted from payload after the explicitly ordered ones
    offset = len(reorder_in.session_ids)
    for sid, sess in all_sessions.items():
        if sid not in reorder_in.session_ids:
            sess.order_index = offset
            offset += 1

    db.commit()
    ordered = (
        db.query(EventSession)
        .order_by(EventSession.order_index.asc(), EventSession.session_date.asc(), EventSession.start_time.asc())
        .all()
    )
    return [_serialize_session_admin(s) for s in ordered]


@router.put("/sessions/{session_id}", response_model=SessionRead)
def update_session(
    session_id: str,
    session_in: SessionUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Update an existing event session."""
    target = db.query(EventSession).filter(EventSession.id == session_id).first()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found.",
        )

    if session_in.title is not None:
        if not session_in.title.strip():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Title cannot be empty.")
        target.title = session_in.title.strip()
    if session_in.description is not None:
        target.description = session_in.description.strip() or None
    if session_in.session_type is not None:
        st = session_in.session_type.strip().upper()
        if st not in ("PHYSICAL", "ONLINE"):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="session_type must be 'PHYSICAL' or 'ONLINE'.")
        target.session_type = st
    if session_in.session_date is not None:
        target.session_date = session_in.session_date
    if session_in.start_time is not None:
        target.start_time = session_in.start_time
    if session_in.end_time is not None:
        target.end_time = session_in.end_time

    if target.session_date.year < 2099 and target.end_time <= target.start_time:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="End time must be after start time.")

    if session_in.venue is not None:
        target.venue = session_in.venue.strip() or None
    if session_in.meeting_url is not None:
        target.meeting_url = session_in.meeting_url.strip() or None
    if session_in.joining_instructions is not None:
        target.joining_instructions = session_in.joining_instructions.strip() or None
    if session_in.xp_reward is not None:
        target.xp_reward = max(0, session_in.xp_reward)
    if session_in.order_index is not None:
        target.order_index = max(0, session_in.order_index)
    if session_in.is_featured is not None:
        if session_in.is_featured:
            db.query(EventSession).filter(EventSession.id != target.id).update({EventSession.is_featured: False})
        target.is_featured = session_in.is_featured
    if session_in.is_active is not None:
        target.is_active = session_in.is_active

    db.commit()
    db.refresh(target)
    return _serialize_session_admin(target)


@router.delete("/sessions/{session_id}")
def delete_session(
    session_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Delete an event session."""
    target = db.query(EventSession).filter(EventSession.id == session_id).first()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found.",
        )

    db.delete(target)
    db.commit()
    return {"success": True, "message": f"Session '{target.title}' deleted."}


@router.post("/quizzes", response_model=QuizSummary, status_code=status.HTTP_201_CREATED)
def create_quiz(
    quiz_in: QuizCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Create a new quiz with its multiple-choice questions from the administrative dashboard."""
    if not quiz_in.title.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Quiz title is required.",
        )

    if not quiz_in.questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one question is required.",
        )

    if quiz_in.session_id:
        session_obj = db.query(EventSession).filter(EventSession.id == quiz_in.session_id).first()
        if not session_obj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Linked event session not found.",
            )

    for idx, q in enumerate(quiz_in.questions):
        cleaned_opts = [o.strip() for o in q.options if o.strip()]
        if not q.question_text.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {idx + 1} text cannot be empty.",
            )
        if len(cleaned_opts) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {idx + 1} must have at least 2 options.",
            )
        if q.correct_option_index < 0 or q.correct_option_index >= len(cleaned_opts):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {idx + 1} has an invalid correct_option_index.",
            )

    new_quiz = Quiz(
        session_id=quiz_in.session_id or None,
        title=quiz_in.title.strip(),
        description=quiz_in.description.strip() if quiz_in.description else None,
        xp_reward=max(0, quiz_in.xp_reward),
        pass_percentage=max(1, min(100, quiz_in.pass_percentage)),
        allow_retakes=quiz_in.allow_retakes,
        max_attempts=max(1, quiz_in.max_attempts),
        is_active=quiz_in.is_active,
    )
    db.add(new_quiz)
    db.flush()

    for idx, q in enumerate(quiz_in.questions):
        cleaned_opts = [o.strip() for o in q.options if o.strip()]
        question_obj = Question(
            quiz_id=new_quiz.id,
            question_text=q.question_text.strip(),
            correct_option_index=q.correct_option_index,
            order_index=q.order_index if q.order_index else idx + 1,
        )
        question_obj.options = cleaned_opts
        db.add(question_obj)

    db.commit()
    db.refresh(new_quiz)

    return QuizSummary(
        id=new_quiz.id,
        session_id=new_quiz.session_id,
        title=new_quiz.title,
        description=new_quiz.description,
        xp_reward=new_quiz.xp_reward,
        pass_percentage=new_quiz.pass_percentage,
        total_questions=len(quiz_in.questions),
        is_completed=False,
        has_passed=False,
        xp_earned=0,
    )


@router.delete("/quizzes/{quiz_id}")
def delete_quiz(
    quiz_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Delete a quiz and its questions."""
    target = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found.",
        )

    db.delete(target)
    db.commit()
    return {"success": True, "message": f"Quiz '{target.title}' deleted."}


@router.post("/quizzes/{quiz_id}/questions", response_model=QuestionRead, status_code=status.HTTP_201_CREATED)
def add_question_to_quiz(
    quiz_id: str,
    question_in: QuestionCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Add a new multiple-choice question with its correct answer to an existing quiz."""
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found.",
        )

    cleaned_opts = [o.strip() for o in question_in.options if o.strip()]
    if not question_in.question_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question text cannot be empty.",
        )
    if len(cleaned_opts) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question must have at least 2 non-empty options.",
        )
    if question_in.correct_option_index < 0 or question_in.correct_option_index >= len(cleaned_opts):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid correct_option_index.",
        )

    existing_count = db.query(Question).filter(Question.quiz_id == quiz_id).count()
    question_obj = Question(
        quiz_id=quiz_id,
        question_text=question_in.question_text.strip(),
        correct_option_index=question_in.correct_option_index,
        order_index=question_in.order_index if question_in.order_index else existing_count + 1,
    )
    question_obj.options = cleaned_opts
    db.add(question_obj)
    db.commit()
    db.refresh(question_obj)

    return QuestionRead(
        id=question_obj.id,
        quiz_id=question_obj.quiz_id,
        question_text=question_obj.question_text,
        options=question_obj.options,
        order_index=question_obj.order_index,
    )


@router.get("/quizzes/{quiz_id}", response_model=AdminQuizDetail)
def get_quiz_for_admin(
    quiz_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Retrieve full quiz details including correct answers for admin editing."""
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    questions = (
        db.query(Question)
        .filter(Question.quiz_id == quiz_id)
        .order_by(Question.order_index.asc())
        .all()
    )

    return AdminQuizDetail(
        id=quiz.id,
        session_id=quiz.session_id,
        title=quiz.title,
        description=quiz.description,
        xp_reward=quiz.xp_reward,
        pass_percentage=quiz.pass_percentage,
        total_questions=len(questions),
        allow_retakes=quiz.allow_retakes,
        max_attempts=quiz.max_attempts,
        is_active=quiz.is_active,
        questions=[
            AdminQuestionRead(
                id=q.id,
                quiz_id=q.quiz_id,
                question_text=q.question_text,
                options=q.options,
                order_index=q.order_index,
                correct_option_index=q.correct_option_index,
            )
            for q in questions
        ],
    )


@router.put("/quizzes/{quiz_id}", response_model=QuizSummary)
def update_quiz(
    quiz_id: str,
    quiz_in: QuizUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    """Update quiz metadata and optionally replace its questions."""
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    if quiz_in.title is not None:
        if not quiz_in.title.strip():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quiz title cannot be empty.")
        quiz.title = quiz_in.title.strip()
    if quiz_in.description is not None:
        quiz.description = quiz_in.description.strip() or None
    if quiz_in.session_id is not None:
        if quiz_in.session_id:
            session_obj = db.query(EventSession).filter(EventSession.id == quiz_in.session_id).first()
            if not session_obj:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Linked event session not found.")
            quiz.session_id = quiz_in.session_id
        else:
            quiz.session_id = None
    if quiz_in.xp_reward is not None:
        quiz.xp_reward = max(0, quiz_in.xp_reward)
    if quiz_in.pass_percentage is not None:
        quiz.pass_percentage = max(1, min(100, quiz_in.pass_percentage))
    if quiz_in.allow_retakes is not None:
        quiz.allow_retakes = quiz_in.allow_retakes
    if quiz_in.max_attempts is not None:
        quiz.max_attempts = max(1, quiz_in.max_attempts)
    if quiz_in.is_active is not None:
        quiz.is_active = quiz_in.is_active

    if quiz_in.questions is not None:
        if len(quiz_in.questions) == 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="At least one question is required.")
        for idx, q in enumerate(quiz_in.questions):
            cleaned_opts = [o.strip() for o in q.options if o.strip()]
            if not q.question_text.strip():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Question {idx + 1} text cannot be empty.")
            if len(cleaned_opts) < 2:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Question {idx + 1} must have at least 2 options.")
            if q.correct_option_index < 0 or q.correct_option_index >= len(cleaned_opts):
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Question {idx + 1} has an invalid correct_option_index.")

        db.query(Question).filter(Question.quiz_id == quiz_id).delete()
        for idx, q in enumerate(quiz_in.questions):
            cleaned_opts = [o.strip() for o in q.options if o.strip()]
            question_obj = Question(
                quiz_id=quiz.id,
                question_text=q.question_text.strip(),
                correct_option_index=q.correct_option_index,
                order_index=q.order_index if q.order_index else idx + 1,
            )
            question_obj.options = cleaned_opts
            db.add(question_obj)

    db.commit()
    db.refresh(quiz)

    total_q = db.query(Question).filter(Question.quiz_id == quiz.id).count()
    return QuizSummary(
        id=quiz.id,
        session_id=quiz.session_id,
        title=quiz.title,
        description=quiz.description,
        xp_reward=quiz.xp_reward,
        pass_percentage=quiz.pass_percentage,
        total_questions=total_q,
        is_completed=False,
        has_passed=False,
        xp_earned=0,
    )


