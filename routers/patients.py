from fastapi import APIRouter,status,HTTPException,Depends,Path
from database import SessionLocal
from models import Patient
from typing import Annotated
from sqlalchemy.orm import Session
from pydantic import BaseModel
from .users import get_current_user


router = APIRouter(
    prefix='/patients',
    tags=['patients']
)  


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session,Depends(get_db)]
user_dependency = Annotated[dict,Depends(get_current_user)]


class patient_model(BaseModel):
    name : str
    age : int
    height : float
    weight : float
    disease :str
    city : str
    contact : str


class update_patient(BaseModel):
    age : int
    height : float
    weight : float
    disease :str
    city : str
    contact : str

@router.get('/',status_code=status.HTTP_200_OK)
async def patients_list(db:db_dependency,user:user_dependency):

    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail='Could not validate user!')
    
    temp = db.query(Patient).filter(Patient.owner_id == user.get('id')).all()

    return temp


@router.get('/{disease}',status_code=status.HTTP_200_OK)
async def search_by_disease(db:db_dependency,disease:str):

    user = db.query(Patient).filter(Patient.disease==disease.casefold()).all()
    
    if user is None:
        raise HTTPException(status_code=404,detail="Patient not found paricular disease! ")
    
    return user


@router.post('/',status_code=status.HTTP_201_CREATED)
async def ceate_patient(db:db_dependency,patient:patient_model,user:user_dependency):

    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail='Could not validate user!')
    
    temp_patient = Patient(**patient.dict(),owner_id=user.get('id'))

    db.add(temp_patient)
    db.commit()


@router.put('/{id}',status_code=status.HTTP_204_NO_CONTENT)
async def update_patient(db:db_dependency,patient:update_patient,id:int):

    temp = db.query(Patient).filter(Patient.id==id).first()

    if temp is None:
        raise HTTPException(status_code=404,detail='Id not match!')

    
    temp.age = patient.age
    temp.height = patient.height
    temp.weight = patient.weight
    temp.disease = patient.disease
    temp.city = patient.city
    temp.contact = patient.contact
    

    db.add(temp)
    db.commit()


@router.delete('/{id}',status_code=status.HTTP_204_NO_CONTENT)
async def del_patient(db:db_dependency,id:int):

    temp = db.query(Patient).filter(Patient.id==id).first()

    if temp is None:
        raise HTTPException(status_code=404,detail='creidentials not match!')
    
    db.delete(temp)
    db.commit()
    


