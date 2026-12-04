import logging
from app.db.session import SessionLocal
from app.models.session import EventSession
from app.models.quiz import Quiz
from app.models.question import Question

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

QUIZZES_DATA = [
    {
        "session_title": "TechCareerX - Cybersecurity and Professional Ethics",
        "title": "TechCareerX – Cybersecurity & Professional Ethics Challenge",
        "description": "Test your knowledge of cybersecurity principles, OWASP risks, encryption, data privacy, and ethical software engineering practices.",
        "xp_reward": 70,
        "pass_percentage": 40,
        "allow_retakes": True,
        "max_attempts": 10,
        "questions": [
            {
                "text": "What does the 'CIA Triad' stand for in cybersecurity?",
                "options": [
                    "Confidentiality, Integrity, Availability",
                    "Cryptography, Identity, Authorization",
                    "Compliance, Inspection, Auditing",
                    "Connectivity, Infrastructure, Access"
                ],
                "correct": 0,
            },
            {
                "text": "What is the primary purpose of Multi-Factor Authentication (MFA)?",
                "options": [
                    "To require two or more independent verification factors, reducing the risk of compromised passwords",
                    "To eliminate the need for HTTPS encryption",
                    "To speed up database SQL queries",
                    "To allow users to share a single password across teams"
                ],
                "correct": 0,
            },
            {
                "text": "Which vulnerability occurs when untrusted user input is concatenated directly into a database query?",
                "options": [
                    "SQL Injection (SQLi)",
                    "Buffer Overflow",
                    "DNS Spoofing",
                    "ARP Poisoning"
                ],
                "correct": 0,
            },
            {
                "text": "Why should passwords always be stored using a slow, salted cryptographic hash (such as bcrypt or Argon2) rather than plain text or MD5?",
                "options": [
                    "To protect user credentials against rainbow table attacks and brute-force cracking if the database leaks",
                    "To allow administrators to read users' original passwords when needed",
                    "To compress the database file size",
                    "To bypass browser CORS policies"
                ],
                "correct": 0,
            },
            {
                "text": "What is the 'Principle of Least Privilege' in secure system design?",
                "options": [
                    "Granting users and services only the minimum access permissions required to perform their tasks",
                    "Giving every developer full root access to production servers",
                    "Disabling all authentication on internal APIs",
                    "Allowing guest users to edit admin configurations"
                ],
                "correct": 0,
            },
            {
                "text": "Under the IEEE Code of Ethics, what should a software engineer do upon discovering a critical security flaw in a live system?",
                "options": [
                    "Promptly disclose the risk to stakeholders/maintainers and work responsibly to remediate it",
                    "Ignore it unless a customer complains publicly",
                    "Sell the exploit details to third-party brokers",
                    "Delete the audit logs to hide the issue"
                ],
                "correct": 0,
            },
            {
                "text": "What is 'Phishing' in social engineering attacks?",
                "options": [
                    "Deceptive messages or fake websites designed to trick users into revealing sensitive credentials or data",
                    "Encrypting server hard drives for hardware maintenance",
                    "Using automated unit tests to find syntax errors",
                    "Compressing network packets for faster streaming"
                ],
                "correct": 0,
            },
            {
                "text": "Why must API keys, JWT secrets, and database credentials NEVER be committed to public Git repositories?",
                "options": [
                    "Automated bots continuously scan public repos to steal exposed secrets and compromise systems within seconds",
                    "Git repositories cannot store text files containing numbers",
                    "It slows down Vite frontend builds",
                    "GitHub automatically deletes repositories with .env files"
                ],
                "correct": 0,
            },
            {
                "text": "What does Cross-Site Scripting (XSS) allow an attacker to do?",
                "options": [
                    "Inject malicious client-side scripts into web pages viewed by other users",
                    "Physically overheat the victim's CPU",
                    "Bypass DNS registration fees",
                    "Convert Python code into machine code"
                ],
                "correct": 0,
            },
            {
                "text": "Which practice demonstrates strong professional ethics when handling user personal data?",
                "options": [
                    "Collecting only necessary data, securing it with encryption, and respecting user privacy and consent",
                    "Sharing user emails with external marketers without consent",
                    "Using production user data unmasked in public demos",
                    "Storing sensitive IDs in browser console logs"
                ],
                "correct": 0,
            },
        ],
    },
    {
        "session_title": "Futurista - CV Building and Career Guidance",
        "title": "Futurista – CV Building & Career Guidance Challenge",
        "description": "Master the art of writing ATS-friendly technical CVs, showcasing projects with measurable impact, and planning your tech career.",
        "xp_reward": 70,
        "pass_percentage": 40,
        "allow_retakes": True,
        "max_attempts": 10,
        "questions": [
            {
                "text": "What does 'ATS' stand for in modern technical recruitment?",
                "options": [
                    "Applicant Tracking System",
                    "Automated Testing Suite",
                    "Algorithmic Talent Score",
                    "Application Transfer Service"
                ],
                "correct": 0,
            },
            {
                "text": "Which format is most effective when writing bullet points for projects or internships on a tech CV?",
                "options": [
                    "Action verb + What you built/did + Measurable impact or outcome (e.g., 'Reduced API latency by 35%')",
                    "Long paragraphs describing daily routines without results",
                    "Listing only the programming language names with no context",
                    "Using vague phrases like 'Helped with coding'"
                ],
                "correct": 0,
            },
            {
                "text": "What is the recommended ideal CV length for an undergraduate or fresh IT graduate?",
                "options": [
                    "1 page (concise, well-structured, and tailored to the target role)",
                    "5 to 6 pages including primary school awards",
                    "Half a page with no project descriptions",
                    "10 pages with full source code snippets"
                ],
                "correct": 0,
            },
            {
                "text": "Why is including a clean, active GitHub profile link valuable on a software engineering CV?",
                "options": [
                    "It provides verifiable proof of code quality, real projects, documentation (READMEs), and consistent learning",
                    "It replaces the need for an interview altogether",
                    "It automatically generates a university degree",
                    "Recruiters only check GitHub profile pictures"
                ],
                "correct": 0,
            },
            {
                "text": "Which file format is safest to submit when sending your CV to companies?",
                "options": [
                    "PDF (preserves formatting cleanly across devices and ATS parsers)",
                    "Raw .txt notepad file",
                    "Editable .docx with complex floating text boxes",
                    "A .zip archive containing screenshots"
                ],
                "correct": 0,
            },
            {
                "text": "How should you tailor your CV before applying for a specific job role (e.g., Backend Intern vs UI/UX Intern)?",
                "options": [
                    "Highlight relevant skills, keywords from the job description, and projects aligned with that specific role",
                    "Send the exact same generic CV to every role without adjustments",
                    "Invent fake work experience to match the job ad",
                    "Remove your contact email to save space"
                ],
                "correct": 0,
            },
            {
                "text": "Which section should generally be avoided or kept minimal on a modern technical CV?",
                "options": [
                    "Irrelevant personal details (marital status, NIC number, full home address) or decorative skill-percentage bars",
                    "Technical skills and core tech stack",
                    "Academic and personal software projects",
                    "Education and relevant coursework"
                ],
                "correct": 0,
            },
            {
                "text": "What makes a LinkedIn profile stand out to tech recruiters?",
                "options": [
                    "A clear headline, concise 'About' summary, featured projects, and engagement with technical communities",
                    "Leaving the headline blank and having no connections",
                    "Posting only unrelated memes every day",
                    "Copying someone else's summary word-for-word"
                ],
                "correct": 0,
            },
            {
                "text": "When listing a university group project on your CV, what is most important to clarify?",
                "options": [
                    "Your specific technical contribution, architecture choices, and tools you personally implemented",
                    "The names and phone numbers of all your teammates",
                    "How many hours you spent in meetings",
                    "Only the grade received without mentioning technologies"
                ],
                "correct": 0,
            },
            {
                "text": "What is a key benefit of seeking career guidance and mentorship early in university?",
                "options": [
                    "Identifying industry skill gaps early, avoiding common pitfalls, and aligning learning with real job market needs",
                    "Guaranteeing a senior architect title immediately upon graduation",
                    "Skipping all university exams and coursework",
                    "Avoiding teamwork and communication skills"
                ],
                "correct": 0,
            },
        ],
    },
    {
        "session_title": "Road to Role - Industry Exposes and Roles",
        "title": "Road to Role – Industry Exposes & Roles Challenge",
        "description": "Explore diverse IT industry roles, engineering workflows, cross-functional collaboration, and career pathways from intern to tech lead.",
        "xp_reward": 70,
        "pass_percentage": 40,
        "allow_retakes": True,
        "max_attempts": 10,
        "questions": [
            {
                "text": "What is the primary responsibility of a Backend Software Engineer?",
                "options": [
                    "Designing server-side logic, REST/GraphQL APIs, databases, authentication, and scalable system architecture",
                    "Creating marketing posters in Photoshop",
                    "Manually entering customer invoices in Excel",
                    "Replacing office printer cartridges"
                ],
                "correct": 0,
            },
            {
                "text": "How does a UI/UX Designer differ from a Frontend Developer?",
                "options": [
                    "UI/UX focuses on user research, wireframes, and visual experience, while Frontend translates designs into interactive code",
                    "UI/UX designers only write SQL queries",
                    "Frontend developers never interact with browsers",
                    "There is no difference; both only manage Linux servers"
                ],
                "correct": 0,
            },
            {
                "text": "What is the primary role of a Cloud / DevOps Engineer in modern software teams?",
                "options": [
                    "Automating CI/CD pipelines, managing cloud infrastructure, monitoring reliability, and streamlining deployments",
                    "Conducting HR salary negotiations",
                    "Designing mobile app icons",
                    "Writing cold-calling sales scripts"
                ],
                "correct": 0,
            },
            {
                "text": "What is the core focus of a Quality Assurance (QA) / Test Automation Engineer?",
                "options": [
                    "Ensuring software quality through test planning, automated test suites, edge-case discovery, and regression checks",
                    "Deleting bug reports before release",
                    "Writing production code without testing",
                    "Managing company social media accounts"
                ],
                "correct": 0,
            },
            {
                "text": "In an Agile Scrum team, what does a Product Manager / Product Owner primarily own?",
                "options": [
                    "Defining product vision, prioritizing the backlog based on user and business value, and aligning stakeholders",
                    "Writing low-level CSS animations",
                    "Configuring office Wi-Fi routers",
                    "Grading university assignments"
                ],
                "correct": 0,
            },
            {
                "text": "Which role specializes in building data pipelines, cleaning large datasets, and enabling analytics/ML models?",
                "options": [
                    "Data Engineer",
                    "Graphic Illustrator",
                    "Network Cabling Technician",
                    "IT Helpdesk Receptionist"
                ],
                "correct": 0,
            },
            {
                "text": "In a typical engineering career progression, what distinguishes a Senior Engineer from a Junior Engineer?",
                "options": [
                    "Ability to design complex systems independently, mentor teammates, foresee trade-offs, and drive architectural decisions",
                    "Typing speed measured in words per minute",
                    "Using the newest dark theme in VS Code",
                    "Working completely in isolation without code reviews"
                ],
                "correct": 0,
            },
            {
                "text": "Why are Code Reviews (Pull Requests) standard practice across professional IT companies?",
                "options": [
                    "They catch bugs early, share domain knowledge, enforce code quality standards, and improve team maintainability",
                    "They slow down projects intentionally",
                    "They allow developers to skip writing tests",
                    "They are only used in university exams"
                ],
                "correct": 0,
            },
            {
                "text": "What does a Solutions Architect primarily focus on?",
                "options": [
                    "Selecting technologies and designing end-to-end scalable, secure system architectures that meet business requirements",
                    "Drawing building floor plans",
                    "Processing monthly payroll checks",
                    "Installing antivirus software on laptops"
                ],
                "correct": 0,
            },
            {
                "text": "Which combination of skills helps undergraduates transition smoothly into their first industry internship?",
                "options": [
                    "Solid CS fundamentals, Git/collaboration workflows, real project experience, and clear communication",
                    "Memorizing textbook definitions without building any projects",
                    "Avoiding feedback from senior developers",
                    "Learning only one framework and refusing to learn anything else"
                ],
                "correct": 0,
            },
        ],
    },
    {
        "session_title": "ITERA - Mock Interview Drive",
        "title": "ITERA – Technical & HR Mock Interview Challenge",
        "description": "Assess your readiness for technical interviews, coding rounds, system design discussions, and behavioral STAR techniques.",
        "xp_reward": 70,
        "pass_percentage": 40,
        "allow_retakes": True,
        "max_attempts": 10,
        "questions": [
            {
                "text": "In behavioral interviews, what does the 'STAR' method framework represent?",
                "options": [
                    "Situation, Task, Action, Result",
                    "Strategy, Testing, Analysis, Review",
                    "Syntax, Type, Array, Record",
                    "Software, Technology, Architecture, Reliability"
                ],
                "correct": 0,
            },
            {
                "text": "When solving an algorithmic whiteboard coding problem, what is the recommended first step before writing code?",
                "options": [
                    "Clarify requirements, constraints, edge cases, and discuss approach with the interviewer",
                    "Immediately start writing optimized code in silence",
                    "Ask the interviewer to provide the solution syntax",
                    "Skip time complexity analysis"
                ],
                "correct": 0,
            },
            {
                "text": "What does Big-O notation primarily evaluate in technical interview code assessments?",
                "options": [
                    "How algorithm execution time or space requirements scale relative to input size (n)",
                    "The number of lines of source code written",
                    "The font size in the developer terminal",
                    "The network download speed of the application"
                ],
                "correct": 0,
            },
            {
                "text": "During an HR interview, how should you answer the common prompt: 'Tell me about yourself'?",
                "options": [
                    "Provide a focused professional elevator pitch: background, key achievements, passions, and why this company excites you",
                    "Recite your full birth story and personal hobbies chronologically",
                    "State only your university GPA and degree title",
                    "Complain about previous professors or project teammates"
                ],
                "correct": 0,
            },
            {
                "text": "Which data structure provides O(1) average-case time complexity for key-value lookups?",
                "options": [
                    "Hash Table / Hash Map",
                    "Singly Linked List",
                    "Binary Search Tree (unbalanced)",
                    "Bubble Sort Array"
                ],
                "correct": 0,
            },
            {
                "text": "When an interviewer asks 'What is your biggest weakness?', what is the best professional response strategy?",
                "options": [
                    "Share a genuine area for growth and clearly explain the concrete steps you are taking to improve it",
                    "Claim that you have zero weaknesses",
                    "Say that you hate working in teams or meeting deadlines",
                    "Refuse to answer the question"
                ],
                "correct": 0,
            },
            {
                "text": "In Object-Oriented Programming (OOP), what does 'Polymorphism' allow?",
                "options": [
                    "Objects of different classes to be treated through a common interface with specialized behavior",
                    "Duplicating identical functions across every file",
                    "Storing data without using variables",
                    "Disabling inheritance in all classes"
                ],
                "correct": 0,
            },
            {
                "text": "What is the purpose of asking thoughtful questions to the interviewer at the end of an interview?",
                "options": [
                    "It demonstrates genuine curiosity about the engineering culture, tech stack, and role expectations",
                    "It is only done to waste time",
                    "You should only ask about vacation days in the first minute",
                    "It lowers your interview score"
                ],
                "correct": 0,
            },
            {
                "text": "In REST API design, which HTTP status code indicates that a new resource was successfully created?",
                "options": [
                    "201 Created",
                    "404 Not Found",
                    "500 Internal Server Error",
                    "401 Unauthorized"
                ],
                "correct": 0,
            },
            {
                "text": "What is the key advantage of participating in mock interviews before real company interviews?",
                "options": [
                    "Reducing anxiety, practicing thinking aloud under time pressure, and receiving constructive feedback",
                    "Receiving a guaranteed job offer without technical screening",
                    "Memorizing every possible question on the internet",
                    "Avoiding the need to write clean code"
                ],
                "correct": 0,
            },
        ],
    },
]


def seed_quizzes():
    db = SessionLocal()
    try:
        # Clear existing quizzes and questions to ensure fresh, pristine state
        logger.info("Cleaning old demo quizzes...")
        db.query(Question).delete()
        db.query(Quiz).delete()
        db.commit()

        # Query all 4 official sessions
        sessions = db.query(EventSession).order_by(EventSession.session_date.asc()).all()
        session_map = {s.title: s.id for s in sessions}

        logger.info(f"Seeding {len(QUIZZES_DATA)} official event quizzes (10 MCQs each)...")

        for q_data in QUIZZES_DATA:
            session_id = session_map.get(q_data["session_title"])
            if not session_id and sessions:
                session_id = sessions[0].id

            quiz = Quiz(
                session_id=session_id,
                title=q_data["title"],
                description=q_data["description"],
                xp_reward=q_data["xp_reward"],  # 70 XP
                pass_percentage=q_data["pass_percentage"],  # 40%
                allow_retakes=q_data["allow_retakes"],  # True
                max_attempts=q_data["max_attempts"],
                is_active=True,
            )
            db.add(quiz)
            db.flush()

            for idx, q_info in enumerate(q_data["questions"], start=1):
                options = list(q_info["options"])
                c_idx = q_info.get("correct", 0)
                if c_idx != 0 and c_idx < len(options):
                    # Guarantee that Option 1 (index 0) is ALWAYS the correct answer for all 40 questions!
                    correct_opt = options.pop(c_idx)
                    options.insert(0, correct_opt)

                question = Question(
                    quiz_id=quiz.id,
                    question_text=q_info["text"],
                    options=options,
                    correct_option_index=0,
                    order_index=idx,
                )
                db.add(question)

        db.commit()
        logger.info("Successfully seeded all 4 official event quizzes and 40 questions!")

        # Verify
        all_quizzes = db.query(Quiz).all()
        print("\n--- Verified Quizzes in Database ---")
        for q in all_quizzes:
            q_cnt = db.query(Question).filter(Question.quiz_id == q.id).count()
            sess = db.query(EventSession).filter(EventSession.id == q.session_id).first()
            s_name = sess.title if sess else "Unlinked"
            print(f"- {q.title} | Event: {s_name} | Questions: {q_cnt} | XP: {q.xp_reward} | Pass: {q.pass_percentage}% | Retakes: {q.allow_retakes}")

    except Exception as e:
        db.rollback()
        logger.error(f"Error seeding quizzes: {e}", exc_info=True)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_quizzes()
