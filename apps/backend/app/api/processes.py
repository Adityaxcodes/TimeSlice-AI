import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database.connection import get_db
from database.repositories.process_repo import ProcessRepository
from scheduling_system.models.process import Process as DomainProcess, ProcessLifecycle
from app.schemas import ProcessCreate, ProcessUpdate, ProcessResponse

router = APIRouter(prefix="/processes", tags=["processes"])

@router.get("", response_model=List[ProcessResponse])
def list_processes(db: Session = Depends(get_db)):
    repo = ProcessRepository(db)
    return repo.list()

@router.post("", response_model=ProcessResponse, status_code=status.HTTP_201_CREATED)
def create_process(proc_in: ProcessCreate, db: Session = Depends(get_db)):
    repo = ProcessRepository(db)
    # Map input DTO to Domain model
    now = datetime.utcnow()
    domain_proc = DomainProcess(
        id=f"proc-{uuid.uuid4().hex[:8]}",
        name=proc_in.name,
        description=proc_in.description,
        goal=proc_in.goal,
        priority=proc_in.priority,
        deadline=proc_in.deadline,
        estimated_effort_hours=proc_in.estimated_effort_hours,
        remaining_effort_hours=proc_in.estimated_effort_hours,
        status=ProcessLifecycle.CREATED,
        tags=[],
        dependency_ids=[],
        progress=0.0,
        health_score=100.0,
        attention_debt=0.0,
        attention_equity=0.0,
        created_at=now,
        updated_at=now
    )
    return repo.create(domain_proc)

@router.get("/{process_id}", response_model=ProcessResponse)
def get_process(process_id: str, db: Session = Depends(get_db)):
    repo = ProcessRepository(db)
    proc = repo.get(process_id)
    if not proc:
        raise HTTPException(status_code=404, detail="Process not found")
    return proc

@router.put("/{process_id}", response_model=ProcessResponse)
def update_process(process_id: str, proc_in: ProcessUpdate, db: Session = Depends(get_db)):
    repo = ProcessRepository(db)
    proc = repo.get(process_id)
    if not proc:
        raise HTTPException(status_code=404, detail="Process not found")
    
    # Update fields from DTO
    update_data = proc_in.model_dump(exclude_unset=True)
    for key, val in update_data.items():
        setattr(proc, key, val)
    proc.updated_at = datetime.utcnow()
    
    return repo.update(proc)

@router.delete("/{process_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_process(process_id: str, db: Session = Depends(get_db)):
    repo = ProcessRepository(db)
    if not repo.delete(process_id):
        raise HTTPException(status_code=404, detail="Process not found")
    return None
