from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta, date

from app.database import get_db
from app.models import User, Ticket, UserSettings, TicketPriority, TicketStatus, UserRole
from app.schemas import (
    UserSettingsUpdate, UserSettingsResponse,
    EngineerDailyReport, EngineerMonthlyReport
)
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/settings", tags=["Settings"])

# ============== User Settings Routes ==============

# Get user settings
@router.get("/user", response_model=UserSettingsResponse)
def get_user_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    
    if not settings:
        # Create default settings
        settings = UserSettings(
            user_id=current_user.id,
            theme="dark",
            wallpaper="default"
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    
    return settings

# Update user settings
@router.put("/user", response_model=UserSettingsResponse)
def update_user_settings(
    settings_data: UserSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    
    if not settings:
        # Create new settings
        settings = UserSettings(user_id=current_user.id)
        db.add(settings)
    
    if settings_data.theme is not None:
        settings.theme = settings_data.theme
    if settings_data.wallpaper is not None:
        settings.wallpaper = settings_data.wallpaper
    if settings_data.custom_wallpaper_url is not None:
        settings.custom_wallpaper_url = settings_data.custom_wallpaper_url
    
    db.commit()
    db.refresh(settings)
    return settings

# ============== Report Routes ==============

# Get daily report for an engineer
@router.get("/reports/daily", response_model=EngineerDailyReport)
def get_daily_report(
    date: str = Query(None, description="Date in YYYY-MM-DD format"),
    engineer_id: Optional[int] = Query(None, description="Engineer ID (optional, defaults to current user)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Parse date or use today
    if date:
        try:
            report_date = datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    else:
        report_date = datetime.utcnow().date()
    
    # Determine which engineer
    if engineer_id:
        if current_user.role not in [UserRole.ADMIN, UserRole.AGENT]:
            raise HTTPException(status_code=403, detail="Access denied")
        engineer = db.query(User).filter(User.id == engineer_id).first()
    else:
        engineer = current_user
    
    if not engineer:
        raise HTTPException(status_code=404, detail="Engineer not found")
    
    # Calculate date boundaries
    start_of_day = datetime.combine(report_date, datetime.min.time())
    end_of_day = datetime.combine(report_date, datetime.max.time())
    
    # Get tickets created on this day
    tickets_created = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.created_at >= start_of_day,
        Ticket.created_at <= end_of_day
    ).count()
    
    # Get tickets resolved on this day
    tickets_resolved = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.resolved_at >= start_of_day,
        Ticket.resolved_at <= end_of_day
    ).count()
    
    # Get tickets closed on this day
    tickets_closed = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.closed_at >= start_of_day,
        Ticket.closed_at <= end_of_day
    ).count()
    
    # Get current status counts
    tickets_in_progress = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.status == TicketStatus.IN_PROGRESS
    ).count()
    
    tickets_open = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.status == TicketStatus.OPEN
    ).count()
    
    # Get tickets that have been open for a while (bleached)
    tickets_bleached = []
    for days in [7, 14, 30]:
        threshold_date = datetime.utcnow() - timedelta(days=days)
        count = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == engineer.id,
            Ticket.created_at < threshold_date,
            Ticket.status.in_([TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.PENDING])
        ).count()
        if count > 0:
            tickets_bleached.append({
                "days": days,
                "count": count
            })
    
    # Calculate average resolution time (for resolved tickets)
    avg_resolution_time = None
    resolved_tickets = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.resolved_at.isnot(None),
        Ticket.resolved_at >= start_of_day,
        Ticket.resolved_at <= end_of_day
    ).all()
    
    if resolved_tickets:
        total_time = sum([
            (t.resolved_at - t.created_at).total_seconds() / 3600 
            for t in resolved_tickets
        ])
        avg_resolution_time = round(total_time / len(resolved_tickets), 2)
    
    return EngineerDailyReport(
        date=report_date.strftime("%Y-%m-%d"),
        engineer_id=engineer.id,
        engineer_name=engineer.full_name,
        tickets_created=tickets_created,
        tickets_resolved=tickets_resolved,
        tickets_closed=tickets_closed,
        tickets_in_progress=tickets_in_progress,
        tickets_open=tickets_open,
        avg_resolution_time_hours=avg_resolution_time,
        tickets_bleached_since_days=tickets_bleached
    )

# Get monthly report for an engineer
@router.get("/reports/monthly", response_model=EngineerMonthlyReport)
def get_monthly_report(
    year: int = Query(None, description="Year (e.g., 2024)"),
    month: int = Query(None, description="Month (1-12)"),
    engineer_id: Optional[int] = Query(None, description="Engineer ID (optional, defaults to current user)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Use current month/year if not provided
    if year is None or month is None:
        now = datetime.utcnow()
        year = year or now.year
        month = month or now.month
    
    if month < 1 or month > 12:
        raise HTTPException(status_code=400, detail="Month must be between 1 and 12")
    
    # Determine which engineer
    if engineer_id:
        if current_user.role not in [UserRole.ADMIN, UserRole.AGENT]:
            raise HTTPException(status_code=403, detail="Access denied")
        engineer = db.query(User).filter(User.id == engineer_id).first()
    else:
        engineer = current_user
    
    if not engineer:
        raise HTTPException(status_code=404, detail="Engineer not found")
    
    # Calculate month boundaries
    start_of_month = datetime(year, month, 1)
    if month == 12:
        end_of_month = datetime(year + 1, 1, 1) - timedelta(seconds=1)
    else:
        end_of_month = datetime(year, month + 1, 1) - timedelta(seconds=1)
    
    # Get daily breakdown
    daily_breakdown = []
    days_in_month = (end_of_month.day)
    
    for day in range(1, days_in_month + 1):
        day_start = datetime(year, month, day)
        day_end = datetime(year, month, day, 23, 59, 59)
        
        created = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == engineer.id,
            Ticket.created_at >= day_start,
            Ticket.created_at <= day_end
        ).count()
        
        resolved = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == engineer.id,
            Ticket.resolved_at >= day_start,
            Ticket.resolved_at <= day_end
        ).count()
        
        closed = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == engineer.id,
            Ticket.closed_at >= day_start,
            Ticket.closed_at <= day_end
        ).count()
        
        daily_breakdown.append({
            "day": day,
            "tickets_created": created,
            "tickets_resolved": resolved,
            "tickets_closed": closed
        })
    
    # Total counts for the month
    total_tickets_created = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.created_at >= start_of_month,
        Ticket.created_at <= end_of_month
    ).count()
    
    total_tickets_resolved = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.resolved_at >= start_of_month,
        Ticket.resolved_at <= end_of_month
    ).count()
    
    total_tickets_closed = db.query(Ticket).filter(
        Ticket.assigned_engineer_id == engineer.id,
        Ticket.closed_at >= start_of_month,
        Ticket.closed_at <= end_of_month
    ).count()
    
    # Tickets bleached summary (older than specific thresholds)
    tickets_bleached_summary = []
    for days in [7, 14, 30, 60, 90]:
        threshold_date = datetime.utcnow() - timedelta(days=days)
        count = db.query(Ticket).filter(
            Ticket.assigned_engineer_id == engineer.id,
            Ticket.created_at < threshold_date,
            Ticket.status.in_([TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.PENDING])
        ).count()
        if count > 0:
            tickets_bleached_summary.append({
                "days": days,
                "count": count
            })
    
    return EngineerMonthlyReport(
        year=year,
        month=month,
        engineer_id=engineer.id,
        engineer_name=engineer.full_name,
        total_tickets_created=total_tickets_created,
        total_tickets_resolved=total_tickets_resolved,
        total_tickets_closed=total_tickets_closed,
        daily_breakdown=daily_breakdown,
        tickets_bleached_summary=tickets_bleached_summary
    )

# Get all engineers for report selection (admin only)
@router.get("/engineers", response_model=List[dict])
def get_engineers_for_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in [UserRole.ADMIN, UserRole.AGENT]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    engineers = db.query(User).filter(
        User.role.in_([UserRole.ENGINEER, UserRole.AGENT]),
        User.is_active == True
    ).all()
    
    return [{"id": e.id, "name": e.full_name, "email": e.email} for e in engineers]

