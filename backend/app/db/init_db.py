import logging
from datetime import date, time, datetime, timezone
from sqlalchemy import inspect, text
from app.db.session import engine, Base, SessionLocal
from app.models import User, EventSession, Quiz, Question
from app.core.security import get_password_hash
from app.core.config import settings

logger = logging.getLogger(__name__)


def init_db():
    """Create all tables and seed initial administrator and benchmark sessions."""
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)

    # Lightweight column migration for existing databases
    inspector = inspect(engine)
    if "users" in inspector.get_table_names():
        user_cols = {col["name"] for col in inspector.get_columns("users")}
        if "profile_picture" not in user_cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN profile_picture TEXT"))
            logger.info("Added profile_picture column to users table.")

    if "sessions" in inspector.get_table_names():
        session_cols = {col["name"] for col in inspector.get_columns("sessions")}
        if "order_index" not in session_cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE sessions ADD COLUMN order_index INTEGER NOT NULL DEFAULT 0"))
            logger.info("Added order_index column to sessions table.")
        if "is_featured" not in session_cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE sessions ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE"))
            logger.info("Added is_featured column to sessions table.")

    db = SessionLocal()
    try:
        # 1. Seed Default Administrator if not exists
        admin = db.query(User).filter(User.email == settings.ADMIN_EMAIL).first()
        if not admin:
            admin = User(
                full_name="Vision Fusion Admin",
                email=settings.ADMIN_EMAIL,
                password_hash=get_password_hash(settings.ADMIN_PASSWORD),
                university="Uva Wellassa University",
                student_id="ADMIN001",
                role="ADMIN",
                character_stage="The Vanguard",
                total_xp=1000,
            )
            db.add(admin)
            logger.info(f"Admin account seeded: {settings.ADMIN_EMAIL}")

        # Seed 2 Sample Demo Students if no students exist yet
        if db.query(User).filter(User.role == "STUDENT").count() == 0:
            sample_students = [
                User(
                    full_name="Nethmi Perera",
                    email="nethmi.sample@uwu.ac.lk",
                    password_hash=get_password_hash("Password123!"),
                    university="Uva Wellassa University",
                    student_id="UWU/CST/22/014",
                    role="STUDENT",
                    character_stage="The Vanguard",
                    total_xp=310,
                ),
                User(
                    full_name="Kasun Bandara",
                    email="kasun.sample@uwu.ac.lk",
                    password_hash=get_password_hash("Password123!"),
                    university="Uva Wellassa University",
                    student_id="UWU/IIT/22/028",
                    role="STUDENT",
                    character_stage="The Pathfinder",
                    total_xp=220,
                ),
            ]
            for s in sample_students:
                db.add(s)
            logger.info("Sample demo students seeded: Nethmi Perera, Kasun Bandara")

        # 2. Seed Default Benchmark Event Sessions if none exist
        if db.query(EventSession).count() == 0:
            sessions_data = [
                {
                    "title": "TechCareerX - Cybersecurity and Professional Ethics",
                    "description": "An interactive session exploring modern cybersecurity fundamentals, threat awareness, data privacy, and professional ethics in the software engineering industry.",
                    "session_type": "ONLINE",
                    "session_date": date(2099, 12, 1),
                    "start_time": time(0, 0),
                    "end_time": time(0, 0),
                    "meeting_url": None,
                    "joining_instructions": "Online session. Date, time, and meeting link to be announced.",
                    "xp_reward": 30,
                },
                {
                    "title": "Futurista - CV Building and Career Guidance",
                    "description": "A practical career readiness workshop focused on crafting ATS-friendly technical CVs, optimizing LinkedIn/GitHub portfolios, and navigating tech career guidance.",
                    "session_type": "ONLINE",
                    "session_date": date(2099, 12, 2),
                    "start_time": time(0, 0),
                    "end_time": time(0, 0),
                    "meeting_url": None,
                    "joining_instructions": "Online session. Date, time, and meeting link to be announced.",
                    "xp_reward": 30,
                },
                {
                    "title": "Road to Role - Industry Exposes and Roles",
                    "description": "An industry exposure session where IT professionals break down real-world engineering roles, team workflows, required skills, and career progression pathways.",
                    "session_type": "PHYSICAL",
                    "session_date": date(2099, 12, 3),
                    "start_time": time(0, 0),
                    "end_time": time(0, 0),
                    "venue": "To Be Announced",
                    "joining_instructions": "Physical session. Date, time, and venue to be announced.",
                    "xp_reward": 30,
                },
                {
                    "title": "ITERA - Mock Interview Drive",
                    "description": "A physical mock interview program where students practise technical and HR interviews with industry professionals and receive personalized feedback to improve their interview skills and confidence.",
                    "session_type": "PHYSICAL",
                    "session_date": date(2099, 12, 4),
                    "start_time": time(0, 0),
                    "end_time": time(0, 0),
                    "venue": "To Be Announced",
                    "joining_instructions": "Physical session. Date, time, and venue to be announced.",
                    "xp_reward": 30,
                },
            ]
            for s_info in sessions_data:
                db.add(EventSession(**s_info))
            logger.info("4 Official Vision Fusion 2.0 IT sessions seeded.")

        # 3. Seed Default Benchmark Quiz if none exist
        if db.query(Quiz).count() == 0:
            first_session = db.query(EventSession).first()
            quiz = Quiz(
                session_id=first_session.id if first_session else None,
                title="AI & Modern Tech Foundations Quiz",
                description="Test your understanding of modern AI paradigms, full-stack principles, and tech career essentials.",
                xp_reward=100,
                pass_percentage=60,
                allow_retakes=False,
                max_attempts=1,
                is_active=True,
            )
            db.add(quiz)
            db.flush()

            questions_data = [
                {
                    "quiz_id": quiz.id,
                    "question_text": "What does ACID stand for in relational database management systems?",
                    "options": [
                        "Atomicity, Consistency, Isolation, Durability",
                        "Async, Concurrency, Integration, Delivery",
                        "Array, Cache, Index, Document",
                        "Authentication, Cryptography, Identity, Directory"
                    ],
                    "correct_option_index": 0,
                    "order_index": 1,
                },
                {
                    "quiz_id": quiz.id,
                    "question_text": "In modern web application design, what is the primary role of JWT tokens?",
                    "options": [
                        "To compile TypeScript to JavaScript",
                        "Stateless, digitally signed authentication between client and server",
                        "To serve static image files",
                        "To perform database migrations"
                    ],
                    "correct_option_index": 1,
                    "order_index": 2,
                },
                {
                    "quiz_id": quiz.id,
                    "question_text": "Which HTTP status code signifies a conflict, such as attempting duplicate participation registration?",
                    "options": [
                        "200 OK",
                        "404 Not Found",
                        "409 Conflict",
                        "500 Internal Server Error"
                    ],
                    "correct_option_index": 2,
                    "order_index": 3,
                },
            ]
            for q_info in questions_data:
                q = Question(
                    quiz_id=q_info["quiz_id"],
                    question_text=q_info["question_text"],
                    correct_option_index=q_info["correct_option_index"],
                    order_index=q_info["order_index"],
                )
                q.options = q_info["options"]
                db.add(q)
            logger.info("Benchmark quiz and questions seeded.")

        db.commit()
        logger.info("Database initialized successfully!")
    except Exception as e:
        db.rollback()
        logger.error(f"Error initializing database: {e}")
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    init_db()

