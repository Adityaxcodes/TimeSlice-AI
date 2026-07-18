from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional
from scheduling_system.models.process import ProcessLifecycle

class ProcessCreate(BaseModel):
    name: str = Field(..., description="Name of the process")
    description: str = Field("", description="Detailed description")
    goal: str = Field("", description="Target or objective")
    priority: int = Field(1, ge=1, le=5, description="Priority level (1-5)")
    deadline: datetime = Field(..., description="Target completion datetime")
    estimated_effort_hours: float = Field(..., gt=0, description="Estimated total hours to complete")

class ProcessUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    goal: Optional[str] = None
    priority: Optional[int] = Field(None, ge=1, le=5)
    deadline: Optional[datetime] = None
    estimated_effort_hours: Optional[float] = Field(None, gt=0)
    remaining_effort_hours: Optional[float] = Field(None, ge=0)
    status: Optional[ProcessLifecycle] = None
    tags: Optional[List[str]] = None
    dependency_ids: Optional[List[str]] = None
    progress: Optional[float] = Field(None, ge=0.0, le=1.0)
    health_score: Optional[float] = Field(None, ge=0.0, le=100.0)
    attention_debt: Optional[float] = None
    attention_equity: Optional[float] = None

class ProcessResponse(BaseModel):
    id: str
    name: str
    description: str
    goal: str
    priority: int
    deadline: datetime
    estimated_effort_hours: float
    remaining_effort_hours: float
    status: ProcessLifecycle
    tags: List[str]
    dependency_ids: List[str]
    progress: float
    health_score: float
    attention_debt: float
    attention_equity: float
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class TimeSliceResponse(BaseModel):
    id: str
    process_id: str
    start_time: datetime
    end_time: datetime
    duration_hours: float
    status: str
    reflection: Optional[str] = None
    progress_gained: float

    class Config:
        from_attributes = True

class ScheduleRequest(BaseModel):
    quantum_hours: float = Field(1.5, gt=0, description="Time quantum size in hours")
    available_hours: float = Field(8.0, gt=0, description="Total available capacity time budget in hours")
    policy_name: str = Field("Round Robin", description="Scheduling policy name (e.g. Round Robin, Priority)")
    process_ids: Optional[List[str]] = Field(None, description="Optional list of process IDs to include in scheduling")
