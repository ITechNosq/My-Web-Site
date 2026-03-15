from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, HelpTopic
from app.schemas import HelpTopicCreate, HelpTopicResponse
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/help-topics", tags=["Help Topics"])

@router.get("/", response_model=List[HelpTopicResponse])
def get_help_topics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topics = db.query(HelpTopic).all()
    return [HelpTopicResponse.model_validate(t) for t in topics]

@router.post("/", response_model=HelpTopicResponse)
def create_help_topic(
    topic_data: HelpTopicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check if help topic already exists
    existing = db.query(HelpTopic).filter(HelpTopic.name == topic_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Help topic already exists")
    
    topic = HelpTopic(
        name=topic_data.name,
        description=topic_data.description,
        category=topic_data.category,
        auto_response=topic_data.auto_response,
        default_assignee_id=topic_data.default_assignee_id,
        default_sla_id=topic_data.default_sla_id
    )
    
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return HelpTopicResponse.model_validate(topic)

@router.put("/{topic_id}", response_model=HelpTopicResponse)
def update_help_topic(
    topic_id: int,
    topic_data: HelpTopicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topic = db.query(HelpTopic).filter(HelpTopic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Help topic not found")
    
    topic.name = topic_data.name
    topic.description = topic_data.description
    topic.category = topic_data.category
    topic.auto_response = topic_data.auto_response
    topic.default_assignee_id = topic_data.default_assignee_id
    topic.default_sla_id = topic_data.default_sla_id
    
    db.commit()
    db.refresh(topic)
    return HelpTopicResponse.model_validate(topic)

@router.delete("/{topic_id}")
def delete_help_topic(
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    topic = db.query(HelpTopic).filter(HelpTopic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Help topic not found")
    
    db.delete(topic)
    db.commit()
    return {"message": "Help topic deleted successfully"}
