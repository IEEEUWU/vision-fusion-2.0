import sys
from pathlib import Path

# Ensure backend directory is in sys.path
BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from app.db.session import SessionLocal, engine
from app.models import User, EventSession, Quiz, Question, Attendance, QuizAttempt, Certificate
from sqlalchemy import func

db = SessionLocal()

print("=" * 95)
print(f"  VISION FUSION 2.0 - DATABASE VIEWER")
print(f"  Connected Engine: {engine.url}")
print("=" * 95)

# 1. Students / Users
print("\n[1] STUDENTS & USERS (Table: users)")
print("-" * 95)
users = db.query(User).order_by(User.role.asc(), User.total_xp.desc()).all()
if not users:
    print("  No users found in database.")
else:
    header = f"{'Role':<8} | {'Full Name':<22} | {'Email':<30} | {'Student ID':<15} | {'XP':<5} | {'Stage':<24} | {'Status':<8}"
    print(header)
    print("-" * len(header))
    for u in users:
        status = "Active" if u.is_active else "Suspended"
        print(f"{u.role:<8} | {u.full_name[:22]:<22} | {u.email[:30]:<30} | {str(u.student_id or 'N/A')[:15]:<15} | {u.total_xp:<5} | {u.character_stage[:24]:<24} | {status:<8}")

# 2. Event Sessions
print("\n[2] EVENT SESSIONS (Table: sessions)")
print("-" * 95)
sessions = db.query(EventSession).order_by(EventSession.session_date.asc()).all()
if not sessions:
    print("  No sessions found.")
else:
    header = f"{'Date':<11} | {'Type':<9} | {'XP':<4} | {'Title':<45}"
    print(header)
    print("-" * len(header))
    for s in sessions:
        print(f"{str(s.session_date):<11} | {s.session_type:<9} | {s.xp_reward:<4} | {s.title[:45]:<45}")

# 3. Quizzes
print("\n[3] OFFICIAL QUIZZES (Table: quizzes)")
print("-" * 95)
quizzes = db.query(Quiz).all()
if not quizzes:
    print("  No quizzes found.")
else:
    header = f"{'XP':<4} | {'Pass%':<6} | {'MCQs':<5} | {'Quiz Title':<60}"
    print(header)
    print("-" * len(header))
    for q in quizzes:
        q_count = db.query(Question).filter(Question.quiz_id == q.id).count()
        print(f"{q.xp_reward:<4} | {q.pass_percentage:<6}% | {q_count:<5} | {q.title[:60]:<60}")

# 4. Summary counts
print("\n[4] OVERALL DATABASE SUMMARY")
print("-" * 95)
total_users = db.query(User).count()
total_students = db.query(User).filter(User.role == 'STUDENT').count()
total_attendance = db.query(Attendance).count()
total_attempts = db.query(QuizAttempt).count()
total_certs = db.query(Certificate).count()
print(f"  • Total Users: {total_users} (Students: {total_students})")
print(f"  • Attendance Records: {total_attendance}")
print(f"  • Quiz Attempts: {total_attempts}")
print(f"  • Issued Certificates: {total_certs}")
print("=" * 95)

db.close()
