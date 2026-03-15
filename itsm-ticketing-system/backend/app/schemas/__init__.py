from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

# Enums
class UserRole(str, Enum):
    END_USER = "end_user"
    AGENT = "agent"
    ENGINEER = "engineer"
    ADMIN = "admin"

class TicketPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class TicketStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    role: UserRole = UserRole.END_USER
    department: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    department: Optional[str] = None
    avatar_url: Optional[str] = None

class UserResponse(UserBase):
    id: int
    is_active: bool
    avatar_url: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Auth Schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Department Schemas
class DepartmentBase(BaseModel):
    name: str
    description: Optional[str] = None

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentResponse(DepartmentBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Help Topic Schemas
class HelpTopicBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    auto_response: Optional[str] = None

class HelpTopicCreate(HelpTopicBase):
    default_assignee_id: Optional[int] = None
    default_sla_id: Optional[int] = None

class HelpTopicResponse(HelpTopicBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# SLA Rule Schemas
class SLARuleBase(BaseModel):
    priority: TicketPriority
    response_time_hours: float
    resolution_time_hours: float

class SLARuleCreate(SLARuleBase):
    pass

class SLARuleResponse(SLARuleBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Comment Schemas
class CommentBase(BaseModel):
    content: str
    is_internal: bool = False

class CommentCreate(CommentBase):
    pass

class CommentResponse(CommentBase):
    id: int
    ticket_id: int
    user_id: int
    created_at: datetime
    user: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

# Attachment Schemas
class AttachmentResponse(BaseModel):
    id: int
    ticket_id: int
    filename: str
    file_size: int
    mime_type: Optional[str] = None
    uploaded_at: datetime
    
    class Config:
        from_attributes = True

# Ticket History Schemas
class TicketHistoryResponse(BaseModel):
    id: int
    ticket_id: int
    user_id: Optional[int] = None
    action: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# Ticket Schemas
class TicketBase(BaseModel):
    subject: str
    description: str
    priority: TicketPriority = TicketPriority.MEDIUM
    department_id: Optional[int] = None
    help_topic_id: Optional[int] = None

class TicketCreate(TicketBase):
    pass

class TicketUpdate(BaseModel):
    subject: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TicketPriority] = None
    status: Optional[TicketStatus] = None
    department_id: Optional[int] = None
    help_topic_id: Optional[int] = None
    assigned_engineer_id: Optional[int] = None

class TicketResponse(TicketBase):
    id: int
    ticket_number: str
    status: TicketStatus
    user_id: int
    assigned_engineer_id: Optional[int] = None
    sla_rule_id: Optional[int] = None
    source: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    response_deadline: Optional[datetime] = None
    resolution_deadline: Optional[datetime] = None
    
    user: Optional[UserResponse] = None
    assigned_engineer: Optional[UserResponse] = None
    department_info: Optional[DepartmentResponse] = None
    help_topic: Optional[HelpTopicResponse] = None
    sla_rule: Optional[SLARuleResponse] = None
    comments: List[CommentResponse] = []
    history: List[TicketHistoryResponse] = []
    
    class Config:
        from_attributes = True

# Ticket List Response
class TicketListResponse(BaseModel):
    id: int
    ticket_number: str
    subject: str
    description: str
    priority: TicketPriority
    status: TicketStatus
    user_id: int
    assigned_engineer_id: Optional[int] = None
    source: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    response_deadline: Optional[datetime] = None
    resolution_deadline: Optional[datetime] = None
    
    user: Optional[UserResponse] = None
    assigned_engineer: Optional[UserResponse] = None
    help_topic: Optional[HelpTopicResponse] = None
    
    class Config:
        from_attributes = True

# Knowledge Base Schemas
class KnowledgeArticleBase(BaseModel):
    title: str
    content: str
    category: Optional[str] = None
    tags: Optional[str] = None
    is_published: bool = True

class KnowledgeArticleCreate(KnowledgeArticleBase):
    pass

class KnowledgeArticleUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    is_published: Optional[bool] = None

class KnowledgeArticleResponse(KnowledgeArticleBase):
    id: int
    views: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Notification Schemas
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: Optional[str] = None
    type: str
    is_read: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Dashboard Stats Schema
class DashboardStats(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    closed_tickets: int
    sla_breached: int
    my_assigned_tickets: int
    tickets_resolved_today: int
    tickets_by_priority: dict
    tickets_by_category: dict
    tickets_by_status: dict
    daily_tickets: List[dict]
    engineer_performance: List[dict]

# User Settings Schemas
class UserSettings(BaseModel):
    theme: str = "dark"
    wallpaper: str = "default"
    custom_wallpaper_url: Optional[str] = None

class UserSettingsUpdate(BaseModel):
    theme: Optional[str] = None
    wallpaper: Optional[str] = None
    custom_wallpaper_url: Optional[str] = None

class UserSettingsResponse(BaseModel):
    id: int
    user_id: int
    theme: str
    wallpaper: str
    custom_wallpaper_url: Optional[str] = None
    
    class Config:
        from_attributes = True

# Report Schemas
class EngineerDailyReport(BaseModel):
    date: str
    engineer_id: int
    engineer_name: str
    tickets_created: int
    tickets_resolved: int
    tickets_closed: int
    tickets_in_progress: int
    tickets_open: int
    avg_resolution_time_hours: Optional[float] = None
    tickets_bleached_since_days: List[dict] = []

class EngineerMonthlyReport(BaseModel):
    year: int
    month: int
    engineer_id: int
    engineer_name: str
    total_tickets_created: int
    total_tickets_resolved: int
    total_tickets_closed: int
    daily_breakdown: List[dict]
    tickets_bleached_summary: List[dict]

