from typing import Optional, List
from datetime import date, time, datetime
from pydantic import BaseModel, ConfigDict


class SessionBase(BaseModel):
    title: str
    description: Optional[str] = None
    session_type: str = "PHYSICAL"  # PHYSICAL, ONLINE
    session_date: date
    start_time: time
    end_time: time
    venue: Optional[str] = None
    meeting_url: Optional[str] = None
    joining_instructions: Optional[str] = None
    xp_reward: int = 60
    order_index: int = 0
    is_featured: bool = False
    is_active: bool = True


class SessionCreate(SessionBase):
    pass


class SessionUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    session_type: Optional[str] = None
    session_date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    venue: Optional[str] = None
    meeting_url: Optional[str] = None
    joining_instructions: Optional[str] = None
    xp_reward: Optional[int] = None
    order_index: Optional[int] = None
    is_featured: Optional[bool] = None
    is_active: Optional[bool] = None


class SessionReorderRequest(BaseModel):
    session_ids: List[str]


class SessionRead(SessionBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    created_at: Optional[datetime] = None
    # User-specific participation state (computed dynamically when authenticated)
    has_participated: bool = False
    declared_at: Optional[datetime] = None
    is_locked: bool = False

