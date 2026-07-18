from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database.connection import get_db
from database.repositories.process_repo import ProcessRepository
from database.repositories.slice_repo import TimeSliceRepository
from scheduling_system.policy.policy_manager import PolicyManager
from app.schemas import ScheduleRequest, TimeSliceResponse

router = APIRouter(prefix="/scheduler", tags=["scheduler"])
policy_manager = PolicyManager()

@router.get("/policies", response_model=List[str])
def list_policies():
    return policy_manager.list_policies()

@router.post("/schedule", response_model=List[TimeSliceResponse])
def run_scheduler(req: ScheduleRequest, db: Session = Depends(get_db)):
    process_repo = ProcessRepository(db)
    slice_repo = TimeSliceRepository(db)
    
    # 1. Fetch processes from DB
    all_processes = process_repo.list()
    
    # Filter if specific process_ids are requested
    if req.process_ids is not None:
        processes = [p for p in all_processes if p.id in req.process_ids]
    else:
        # Default to Active processes
        processes = [p for p in all_processes if p.status.value == "Active"]
        
    if not processes:
        raise HTTPException(status_code=400, detail="No active processes to schedule.")
        
    # 2. Get policy
    try:
        policy = policy_manager.get_policy(req.policy_name)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    # 3. Generate slices
    generated_slices = policy.generate_slices(
        processes=processes,
        quantum_hours=req.quantum_hours,
        available_hours=req.available_hours
    )
    
    # 4. Clear old scheduled/unsaved slices and save new ones
    existing_slices = slice_repo.list()
    for s in existing_slices:
        if s.status == "Scheduled":
            slice_repo.delete(s.id)
            
    saved_slices = []
    for slice_item in generated_slices:
        saved_slices.append(slice_repo.create(slice_item))
        
    return saved_slices

@router.get("/slices", response_model=List[TimeSliceResponse])
def list_slices(db: Session = Depends(get_db)):
    slice_repo = TimeSliceRepository(db)
    return slice_repo.list()
