from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict


# Question Schema for Students (Anti-Cheat: Correct Answer is OMITTED)
class QuestionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    quiz_id: str
    question_text: str
    options: List[str]
    order_index: int


class QuestionCreate(BaseModel):
    question_text: str
    options: List[str]
    correct_option_index: int = 0
    order_index: int = 0


class AdminQuestionRead(QuestionRead):
    correct_option_index: int


class QuizCreate(BaseModel):
    session_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    xp_reward: int = 70
    pass_percentage: int = 40
    allow_retakes: bool = True
    max_attempts: int = 10
    is_active: bool = True
    questions: List[QuestionCreate]


class QuizUpdate(BaseModel):
    session_id: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    xp_reward: Optional[int] = None
    pass_percentage: Optional[int] = None
    allow_retakes: Optional[bool] = None
    max_attempts: Optional[int] = None
    is_active: Optional[bool] = None
    questions: Optional[List[QuestionCreate]] = None


# Quiz Summary for Listing
class QuizSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    xp_reward: int
    pass_percentage: int
    total_questions: int = 0
    is_completed: bool = False
    user_score: Optional[int] = None
    user_percentage: Optional[float] = None
    has_passed: bool = False
    xp_earned: int = 0
    is_locked: bool = False
    lock_reason: Optional[str] = None
    retake_available_at: Optional[datetime] = None
    retake_cooldown_seconds: int = 0


# Detailed Quiz View with Questions
class QuizDetail(QuizSummary):
    questions: List[QuestionRead] = []


class AdminQuizDetail(QuizSummary):
    allow_retakes: bool = True
    max_attempts: int = 10
    is_active: bool = True
    questions: List[AdminQuestionRead] = []


# Quiz Submission Request Payload: { "answers": { "<question_id>": selected_index } }
class QuizSubmission(BaseModel):
    answers: dict[str, int]


# Quiz Result Question Review (returned ONLY after submission)
class QuestionReviewItem(BaseModel):
    question_id: str
    question_text: str
    options: List[str]
    selected_option_index: Optional[int] = None
    correct_option_index: int
    is_correct: bool


# Quiz Result Response
class QuizResultResponse(BaseModel):
    quiz_id: str
    quiz_title: str
    score: int
    total_questions: int
    percentage: float
    passed: bool
    pass_percentage: int
    xp_awarded: int
    new_total_xp: int
    character_stage: str
    has_evolved: bool
    is_certificate_eligible: bool
    message: str
    attempt_id: str
    question_results: List[QuestionReviewItem] = []

