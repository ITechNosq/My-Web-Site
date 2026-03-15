from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, SLARule
from app.schemas import SLARuleCreate, SLARuleResponse
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/sla-rules", tags=["SLA Rules"])

@router.get("/", response_model=List[SLARuleResponse])
def get_sla_rules(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rules = db.query(SLARule).all()
    return [SLARuleResponse.model_validate(r) for r in rules]

@router.post("/", response_model=SLARuleResponse)
def create_sla_rule(
    sla_data: SLARuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check if SLA rule for this priority already exists
    existing = db.query(SLARule).filter(SLARule.priority == sla_data.priority).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"SLA rule for priority {sla_data.priority} already exists")
    
    sla_rule = SLARule(
        priority=sla_data.priority,
        response_time_hours=sla_data.response_time_hours,
        resolution_time_hours=sla_data.resolution_time_hours
    )
    
    db.add(sla_rule)
    db.commit()
    db.refresh(sla_rule)
    return SLARuleResponse.model_validate(sla_rule)

@router.put("/{sla_id}", response_model=SLARuleResponse)
def update_sla_rule(
    sla_id: int,
    sla_data: SLARuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sla_rule = db.query(SLARule).filter(SLARule.id == sla_id).first()
    if not sla_rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    
    sla_rule.priority = sla_data.priority
    sla_rule.response_time_hours = sla_data.response_time_hours
    sla_rule.resolution_time_hours = sla_data.resolution_time_hours
    
    db.commit()
    db.refresh(sla_rule)
    return SLARuleResponse.model_validate(sla_rule)

@router.delete("/{sla_id}")
def delete_sla_rule(
    sla_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sla_rule = db.query(SLARule).filter(SLARule.id == sla_id).first()
    if not sla_rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    
    db.delete(sla_rule)
    db.commit()
    return {"message": "SLA rule deleted successfully"}

