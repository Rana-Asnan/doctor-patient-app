from fastapi import FastAPI,status,HTTPException,Depends,Path
from database import engine,SessionLocal
import models
from typing import Annotated
from sqlalchemy.orm import Session
from routers import users,patients
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI()

app.include_router(users.router)
app.include_router(patients.router)

models.Base.metadata.create_all(bind=engine)


app.add_middleware(
      CORSMiddleware,
      allow_origins=["*"],  # or ["http://127.0.0.1:5500", ...] if using a dev server
      allow_credentials=True,
      allow_methods=["*"],
      allow_headers=["*"],
  )

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

db_dependency = Annotated[Session,Depends(get_db)]


