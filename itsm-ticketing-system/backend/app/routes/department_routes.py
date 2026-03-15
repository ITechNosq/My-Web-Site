from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Department
from app.schemas import DepartmentCreate, DepartmentResponse
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/departments", tags=["Departments"])

@router.get("/", response_model=List[DepartmentResponse])
def get_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    departments = db.query(Department).all()
    return [DepartmentResponse.model_validate(d) for d in departments]

@router.post("/", response_model=DepartmentResponse)
def create_department(
    department_data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check if department already exists
    existing = db.query(Department).filter(Department.name == department_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Department already exists")
    
    department = Department(
        name=department_data.name,
        description=department_data.description
    )
    
    db.add(department)
    db.commit()
    db.refresh(department)
    return DepartmentResponse.model_validate(department)

@router.delete("/{department_id}")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    department = db.query(Department).filter(Department.id == department_id).first()
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    
    db.delete(department)
    db.commit()
    return {"message": "Department deleted successfully"}
