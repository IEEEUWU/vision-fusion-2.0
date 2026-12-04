import logging
from datetime import date, time
from app.db.session import SessionLocal
from app.models.session import EventSession

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

OFFICIAL_EVENTS = [
    {
        "title": "TechCareerX - Cybersecurity and Professional Ethics",
        "description": "An interactive session exploring modern cybersecurity fundamentals, threat awareness, data privacy, and professional ethics in the software engineering industry.",
        "session_type": "ONLINE",
        "session_date": date(2026, 12, 10),
        "start_time": time(14, 0),
        "end_time": time(16, 30),
        "venue": None,
        "meeting_url": "https://meet.google.com/visionfusion-techcareerx",
        "joining_instructions": "Online session via Google Meet. Join using your registered student email. (Date tentative)",
        "xp_reward": 30,
    },
    {
        "title": "Futurista - CV Building and Career Guidance",
        "description": "A practical career readiness workshop focused on crafting ATS-friendly technical CVs, optimizing LinkedIn/GitHub portfolios, and navigating tech career guidance.",
        "session_type": "ONLINE",
        "session_date": date(2026, 12, 11),
        "start_time": time(10, 0),
        "end_time": time(12, 30),
        "venue": None,
        "meeting_url": "https://meet.google.com/visionfusion-futurista",
        "joining_instructions": "Online session via Google Meet. Please keep microphones muted upon joining. (Date tentative)",
        "xp_reward": 30,
    },
    {
        "title": "Road to Role - Industry Exposes and Roles",
        "description": "An industry exposure session where IT professionals break down real-world engineering roles, team workflows, required skills, and career progression pathways.",
        "session_type": "PHYSICAL",
        "session_date": date(2026, 12, 12),
        "start_time": time(9, 30),
        "end_time": time(12, 30),
        "venue": "Faculty Complex Hall A, Uva Wellassa University",
        "meeting_url": None,
        "joining_instructions": "Open to all undergraduates. Interactive Q&A with industry guest speakers.",
        "xp_reward": 30,
    },
    {
        "title": "ITERA - Mock Interview Drive",
        "description": "A physical mock interview program where students practise technical and HR interviews with industry professionals and receive personalized feedback to improve their interview skills and confidence.",
        "session_type": "PHYSICAL",
        "session_date": date(2026, 12, 13),
        "start_time": time(9, 0),
        "end_time": time(13, 0),
        "venue": "Main Auditorium & Career Labs, Uva Wellassa University",
        "meeting_url": None,
        "joining_instructions": "Please arrive on time with a printed copy of your updated CV / Resume.",
        "xp_reward": 30,
    },
]

def update_sessions():
    db = SessionLocal()
    try:
        existing_sessions = db.query(EventSession).order_by(EventSession.session_date.asc(), EventSession.created_at.asc()).all()
        logger.info(f"Found {len(existing_sessions)} existing event sessions in database.")

        for i, new_data in enumerate(OFFICIAL_EVENTS):
            if i < len(existing_sessions):
                session = existing_sessions[i]
                logger.info(f"Updating session {i+1} [ID: {session.id}]: '{session.title}' -> '{new_data['title']}'")
                for key, val in new_data.items():
                    setattr(session, key, val)
            else:
                logger.info(f"Adding new session {i+1}: '{new_data['title']}'")
                session = EventSession(**new_data)
                db.add(session)

        # Remove any extra sessions beyond the 4 official events
        if len(existing_sessions) > len(OFFICIAL_EVENTS):
            for extra in existing_sessions[len(OFFICIAL_EVENTS):]:
                logger.info(f"Removing extra session [ID: {extra.id}]: '{extra.title}'")
                db.delete(extra)

        db.commit()
        logger.info("Successfully updated all 4 official Vision Fusion 2.0 IT events in database!")

        # Verify
        updated = db.query(EventSession).order_by(EventSession.session_date.asc()).all()
        print("\n--- Current Verified Sessions in Database ---")
        for s in updated:
            mode_badge = f"[{s.session_type}]"
            loc = s.venue if s.session_type == "PHYSICAL" else s.meeting_url
            print(f"{s.session_date} {s.start_time.strftime('%H:%M')}-{s.end_time.strftime('%H:%M')} | {mode_badge:10} | {s.title} ({loc})")

    except Exception as e:
        db.rollback()
        logger.error(f"Error updating sessions: {e}", exc_info=True)
        raise
    finally:
        db.close()

if __name__ == "__main__":
    update_sessions()
