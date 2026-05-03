from database import Base
from sqlalchemy import String,Integer,Column,Float,ForeignKey

 
class Doctors(Base):
    __tablename__ = 'doctors'
    id = Column(Integer,primary_key=True,index=True)
    name = Column(String,nullable=False)
    email = Column(String,unique=True,nullable=False)
    hashed_password = Column(String,nullable=False)


class Patient(Base):
    __tablename__ = 'patients'
    id = Column(Integer,primary_key=True,index=True)
    name = Column(String)
    age = Column(Integer)
    disease = Column(String)
    height = Column(Float)
    weight = Column(Float)
    city = Column(String)
    contact = Column(String) 
    owner_id = Column(Integer,ForeignKey('doctors.id'))
