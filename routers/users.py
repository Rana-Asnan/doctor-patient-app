from fastapi import APIRouter,status,HTTPException,Depends,Path
from database import SessionLocal
from models import Doctors
from typing import Annotated
from sqlalchemy.orm import Session
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import jwt,JWTError
from datetime import timedelta,datetime
from fastapi.security import OAuth2PasswordBearer

router = APIRouter(
    prefix='/user',
    tags=['user']
)

Secret_KEY ='0596c2493bb86f5280abf5707874b5c2ef40bb34cd5125d77e7a56e74a170344'
ALGORITHM = 'HS256'


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session,Depends(get_db)]
bcrypt_context = CryptContext(schemes=['bcrypt'],deprecated='auto')
oauth_berear = OAuth2PasswordBearer(tokenUrl='/user/login')


class doctor_model(BaseModel):
    name : str
    email : str
    password : str = Path(min_length=6)


class login_model(BaseModel):
    email : str
    password : str 


class Token(BaseModel):
    access_token : str
    token_type : str


def create_token(username:str,id:int,expires_delta:timedelta):
    encode = {'sub':username,'id':id}
    expires = datetime.utcnow() + expires_delta
    encode.update({'exp':expires})
    return jwt.encode(encode,Secret_KEY,algorithm=ALGORITHM)



def authentication(email:str,password:str,db):

    user = db.query(Doctors).filter(Doctors.email == email).first()

    if user is None:
        raise HTTPException(status_code=404,detail='Invalid Email!' )
    if not bcrypt_context.verify(password,user.hashed_password):
        raise HTTPException(status_code=404,detail='Invalid Password!' )
    return user


async def get_current_user(token:Annotated[str,Depends(oauth_berear)]):
    try:
        payload = jwt.decode(token,Secret_KEY,algorithms=ALGORITHM)
        username:str = payload.get('sub')
        id:int = payload.get('id')

        if username is None and id is None:
            raise HTTPException(status_code=401,detail='Unauthorized')
        
        return {'name':username,'id':id}

    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail='Could not validate user!')


@router.get('/')
async def doctors_list(db:db_dependency):
    return db.query(Doctors).all()



@router.post('/register',status_code=status.HTTP_201_CREATED)
async def create_doctor(db:db_dependency,doctor:doctor_model):
    print(len(doctor.password))
    doc = Doctors(
        name = doctor.name,
        email = doctor.email,
        hashed_password = bcrypt_context.hash(doctor.password)
    )

    db.add(doc)
    db.commit()
    



@router.post('/login',response_model=Token)
async def login(db:db_dependency,login_data:login_model):

    user = authentication(login_data.email,login_data.password,db)

    if user is None:
        raise HTTPException(status_code=404,detail='Invalid Credentials!' )
    
    token = create_token(user.name,user.id,timedelta(minutes=20))

    return {'access_token':token,'token_type':'bearer'}

    
