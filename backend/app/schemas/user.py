from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# Registration Request
class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=72)
    university: Optional[str] = "Uva Wellassa University"
    student_id: Optional[str] = None


# Login Request
class UserLogin(BaseModel):
    email: EmailStr
    password: str


# User Profile Response
class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    full_name: str
    email: str
    university: Optional[str]
    student_id: Optional[str]
    profile_picture: Optional[str] = None
    role: str
    total_xp: int
    character_stage: str
    is_active: bool
    created_at: Optional[datetime] = None


# Token Response
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


# User Profile with Progression Details
class UserProgressRead(UserRead):
    stage_slug: str
    stage_progress_percent: float
    overall_percent: float
    xp_to_next_stage: int
    next_stage_title: str
    is_certificate_eligible: bool


# Forgot Password Request
class ForgotPasswordRequest(BaseModel):
    email: EmailStr


# Forgot Password Response
class ForgotPasswordResponse(BaseModel):
    message: str
    email: str
    reset_token: str
    verification_code: Optional[str] = None
    email_sent: bool = False


# Reset Password Request
class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_token: str
    verification_code: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=6, max_length=72)


# Reset Password Response
class ResetPasswordResponse(BaseModel):
    success: bool
    message: str


# Self-Service Profile Update Request
class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    university: Optional[str] = Field(None, max_length=150)
    student_id: Optional[str] = Field(None, max_length=50)
    profile_picture: Optional[str] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = Field(None, min_length=6, max_length=72)
