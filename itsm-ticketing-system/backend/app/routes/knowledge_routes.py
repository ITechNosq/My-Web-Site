from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models import User, KnowledgeArticle, UserRole
from app.schemas import KnowledgeArticleCreate, KnowledgeArticleUpdate, KnowledgeArticleResponse
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/knowledge-base", tags=["Knowledge Base"])

# Get all articles
@router.get("/", response_model=List[KnowledgeArticleResponse])
def get_articles(
    skip: int = 0,
    limit: int = 50,
    category: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(KnowledgeArticle).filter(KnowledgeArticle.is_published == True)
    
    if category:
        query = query.filter(KnowledgeArticle.category == category)
    
    articles = query.order_by(KnowledgeArticle.views.desc()).offset(skip).limit(limit).all()
    return [KnowledgeArticleResponse.model_validate(a) for a in articles]

# Get single article
@router.get("/{article_id}", response_model=KnowledgeArticleResponse)
def get_article(
    article_id: int,
    db: Session = Depends(get_db)
):
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    # Increment view count
    article.views += 1
    db.commit()
    
    return KnowledgeArticleResponse.model_validate(article)

# Create article (admin/engineer only)
@router.post("/", response_model=KnowledgeArticleResponse)
def create_article(
    article_data: KnowledgeArticleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only engineers and admins can create articles
    if current_user.role not in [UserRole.ENGINEER, UserRole.AGENT, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Only engineers and admins can create articles")
    
    article = KnowledgeArticle(
        title=article_data.title,
        content=article_data.content,
        category=article_data.category,
        tags=article_data.tags,
        is_published=article_data.is_published
    )
    
    db.add(article)
    db.commit()
    db.refresh(article)
    
    return KnowledgeArticleResponse.model_validate(article)

# Update article
@router.put("/{article_id}", response_model=KnowledgeArticleResponse)
def update_article(
    article_id: int,
    article_data: KnowledgeArticleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only engineers and admins can update articles
    if current_user.role not in [UserRole.ENGINEER, UserRole.AGENT, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Only engineers and admins can update articles")
    
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    if article_data.title is not None:
        article.title = article_data.title
    if article_data.content is not None:
        article.content = article_data.content
    if article_data.category is not None:
        article.category = article_data.category
    if article_data.tags is not None:
        article.tags = article_data.tags
    if article_data.is_published is not None:
        article.is_published = article_data.is_published
    
    db.commit()
    db.refresh(article)
    
    return KnowledgeArticleResponse.model_validate(article)

# Delete article
@router.delete("/{article_id}")
def delete_article(
    article_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only admins can delete articles
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can delete articles")
    
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    db.delete(article)
    db.commit()
    
    return {"message": "Article deleted successfully"}

