from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.models import User, Ticket, TicketHistory, Comment, HelpTopic, SLARule, Department, TicketPriority, TicketStatus, UserRole
from app.schemas import (
    TicketCreate, TicketUpdate, TicketResponse, TicketListResponse,
    CommentCreate, CommentResponse, DashboardStats
)
from app.dependencies import get_current_user, get_current_engineer
from app.utils.jwt_handler import generate_ticket_number

router = APIRouter(prefix="/api/tickets", tags=["Tickets"])

# Create a new ticket
@router.post("/", response_model=TicketResponse)
def create_ticket(
    ticket_data: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Generate ticket number
    ticket_number = generate_ticket_number()
    
    # Get SLA rule based on priority
    sla_rule = db.query(SLARule).filter(SLARule.priority == ticket_data.priority).first()
    
    # Calculate deadlines
    response_deadline = None
    resolution_deadline = None
    if sla_rule:
        response_deadline = datetime.utcnow() + timedelta(hours=sla_rule.response_time_hours)
        resolution_deadline = datetime.utcnow() + timedelta(hours=sla_rule.resolution_time_hours)
    
    # Create ticket
    new_ticket = Ticket(
        ticket_number=ticket_number,
        subject=ticket_data.subject,
        description=ticket_data.description,
        user_id=current_user.id,
        priority=ticket_data.priority,
        department_id=ticket_data.department_id,
        help_topic_id=ticket_data.help_topic_id,
        sla_rule_id=sla_rule.id if sla_rule else None,
        response_deadline=response_deadline,
        resolution_deadline=resolution_deadline,
        source="web"
    )
    
    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)
    
    # Add to history
    history = TicketHistory(
        ticket_id=new_ticket.id,
        user_id=current_user.id,
        action="created",
        new_value=f"Ticket created with priority {ticket_data.priority.value}"
    )
    db.add(history)
    db.commit()
    
    # Reload with relationships
    db.refresh(new_ticket)
    return TicketResponse.model_validate(new_ticket)

# Get all tickets (with filters)
@router.get("/", response_model=List[TicketListResponse])
def get_tickets(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    assigned_engineer_id: Optional[int] = None,
    help_topic_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Ticket)
    
    # Apply filters
    if status:
        query = query.filter(Ticket.status == status)
    if priority:
        query = query.filter(Ticket.priority == priority)
    if assigned_engineer_id:
        query = query.filter(Ticket.assigned_engineer_id == assigned_engineer_id)
    if help_topic_id:
        query = query.filter(Ticket.help_topic_id == help_topic_id)
    
    # Role-based filtering
    if current_user.role in [UserRole.END_USER]:
        query = query.filter(Ticket.user_id == current_user.id)
    elif current_user.role in [UserRole.ENGINEER]:
        query = query.filter(
            (Ticket.assigned_engineer_id == current_user.id) | 
            (Ticket.status == TicketStatus.OPEN)
        )
    
    tickets = query.order_by(Ticket.created_at.desc()).offset(skip).limit(limit).all()
    return [TicketListResponse.model_validate(t) for t in tickets]

# Get single ticket
@router.get("/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check access
    if current_user.role == UserRole.END_USER and ticket.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return TicketResponse.model_validate(ticket)

# Update ticket
@router.put("/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: int,
    ticket_data: TicketUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_engineer)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Track changes
    changes = []
    
    if ticket_data.subject is not None and ticket_data.subject != ticket.subject:
        changes.append(f"Subject: {ticket.subject} -> {ticket_data.subject}")
        ticket.subject = ticket_data.subject
    
    if ticket_data.description is not None and ticket_data.description != ticket.description:
        changes.append("Description updated")
        ticket.description = ticket_data.description
    
    if ticket_data.priority is not None and ticket_data.priority != ticket.priority:
        changes.append(f"Priority: {ticket.priority.value} -> {ticket_data.priority.value}")
        ticket.priority = ticket_data.priority
        
        # Update SLA deadlines
        sla_rule = db.query(SLARule).filter(SLARule.priority == ticket_data.priority).first()
        if sla_rule:
            ticket.sla_rule_id = sla_rule.id
            ticket.response_deadline = datetime.utcnow() + timedelta(hours=sla_rule.response_time_hours)
            ticket.resolution_deadline = datetime.utcnow() + timedelta(hours=sla_rule.resolution_time_hours)
    
    if ticket_data.status is not None and ticket_data.status != ticket.status:
        changes.append(f"Status: {ticket.status.value} -> {ticket_data.status.value}")
        ticket.status = ticket_data.status
        
        if ticket_data.status == TicketStatus.RESOLVED:
            ticket.resolved_at = datetime.utcnow()
        elif ticket_data.status == TicketStatus.CLOSED:
            ticket.closed_at = datetime.utcnow()
    
    if ticket_data.department_id is not None and ticket_data.department_id != ticket.department_id:
        changes.append(f"Department changed")
        ticket.department_id = ticket_data.department_id
    
    if ticket_data.help_topic_id is not None and ticket_data.help_topic_id != ticket.help_topic_id:
        changes.append("Help topic changed")
        ticket.help_topic_id = ticket_data.help_topic_id
    
    if ticket_data.assigned_engineer_id is not None and ticket_data.assigned_engineer_id != ticket.assigned_engineer_id:
        old_engineer = db.query(User).filter(User.id == ticket.assigned_engineer_id).first() if ticket.assigned_engineer_id else None
        new_engineer = db.query(User).filter(User.id == ticket_data.assigned_engineer_id).first()
        changes.append(f"Assigned: {old_engineer.full_name if old_engineer else 'None'} -> {new_engineer.full_name if new_engineer else 'None'}")
        ticket.assigned_engineer_id = ticket_data.assigned_engineer_id
    
    # Add history entries
    for change in changes:
        history = TicketHistory(
            ticket_id=ticket.id,
            user_id=current_user.id,
            action="updated",
            new_value=change
        )
        db.add(history)
    
    db.commit()
    db.refresh(ticket)
    return TicketResponse.model_validate(ticket)

# Add comment to ticket
@router.post("/{ticket_id}/comments", response_model=CommentResponse)
def add_comment(
    ticket_id: int,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check access for internal comments
    if comment_data.is_internal and current_user.role not in [UserRole.AGENT, UserRole.ENGINEER, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Internal comments not allowed")
    
    comment = Comment(
        ticket_id=ticket_id,
        user_id=current_user.id,
        content=comment_data.content,
        is_internal=comment_data.is_internal
    )
    
    db.add(comment)
    
    # Add history
    history = TicketHistory(
        ticket_id=ticket_id,
        user_id=current_user.id,
        action="comment_added",
        new_value=comment_data.content[:100] + "..." if len(comment_data.content) > 100 else comment_data.content
    )
    db.add(history)
    
    db.commit()
    db.refresh(comment)
    return CommentResponse.model_validate(comment)

# Get ticket comments
@router.get("/{ticket_id}/comments", response_model=List[CommentResponse])
def get_ticket_comments(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    query = db.query(Comment).filter(Comment.ticket_id == ticket_id)
    
    # Hide internal comments from end users
    if current_user.role == UserRole.END_USER:
        query = query.filter(Comment.is_internal == False)
    
    comments = query.order_by(Comment.created_at.asc()).all()
    return [CommentResponse.model_validate(c) for c in comments]

# Get dashboard stats
@router.get("/stats/dashboard", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Basic counts
    total_tickets = db.query(Ticket).count()
    open_tickets = db.query(Ticket).filter(Ticket.status == TicketStatus.OPEN).count()
    in_progress = db.query(Ticket).filter(Ticket.status == TicketStatus.IN_PROGRESS).count()
    resolved = db.query(Ticket).filter(Ticket.status == TicketStatus.RESOLVED).count()
    closed = db.query(Ticket).filter(Ticket.status == TicketStatus.CLOSED).count()
    
    # SLA breaches
    now = datetime.utcnow()
    sla_breached = db.query(Ticket).filter(
        Ticket.resolution_deadline < now,
        Ticket.status.in_([TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.PENDING])
    ).count()
    
    # My assigned tickets
    my_assigned = 0
    tickets_resolved_today = 0
    if current_user.role in [UserRole.ENGINEER, UserRole.AGENT, UserRole.ADMIN]:
        my_assigned = db.query(Ticket).filter(Ticket.assigned_engineer_id == current_user.id).count()
        today = datetime.utcnow().date()
        tickets_resolved_today = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == current_user.id,
            Ticket.resolved_at >= datetime.combine(today, datetime.min.time())
        ).count()
    
    # Tickets by priority
    tickets_by_priority = {}
    for priority in TicketPriority:
        count = db.query(Ticket).filter(Ticket.priority == priority).count()
        tickets_by_priority[priority.value] = count
    
    # Tickets by category (help topic)
    tickets_by_category = {}
    topics = db.query(HelpTopic).all()
    for topic in topics:
        count = db.query(Ticket).filter(Ticket.help_topic_id == topic.id).count()
        if count > 0:
            tickets_by_category[topic.name] = count
    
    # Tickets by status
    tickets_by_status = {}
    for status in TicketStatus:
        count = db.query(Ticket).filter(Ticket.status == status).count()
        tickets_by_status[status.value] = count
    
    # Daily tickets (last 7 days)
    daily_tickets = []
    for i in range(6, -1, -1):
        date = datetime.utcnow().date() - timedelta(days=i)
        count = db.query(Ticket).filter(
            Ticket.created_at >= datetime.combine(date, datetime.min.time()),
            Ticket.created_at <= datetime.combine(date, datetime.max.time())
        ).count()
        daily_tickets.append({
            "date": date.strftime("%Y-%m-%d"),
            "count": count
        })
    
    # Engineer performance
    engineer_performance = []
    engineers = db.query(User).filter(User.role == UserRole.ENGINEER).all()
    for engineer in engineers:
        resolved_count = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == engineer.id,
            Ticket.status == TicketStatus.RESOLVED
        ).count()
        engineer_performance.append({
            "name": engineer.full_name,
            "resolved": resolved_count
        })
    
    return DashboardStats(
        total_tickets=total_tickets,
        open_tickets=open_tickets,
        in_progress_tickets=in_progress,
        resolved_tickets=resolved,
        closed_tickets=closed,
        sla_breached=sla_breached,
        my_assigned_tickets=my_assigned,
        tickets_resolved_today=tickets_resolved_today,
        tickets_by_priority=tickets_by_priority,
        tickets_by_category=tickets_by_category,
        tickets_by_status=tickets_by_status,
        daily_tickets=daily_tickets,
        engineer_performance=engineer_performance
    )

