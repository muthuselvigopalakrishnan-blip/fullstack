from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import models, schemas, database
from database import engine, get_db
from typing import List, Optional

# Create tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Nambikkai Support Backend")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Root endpoint
@app.get("/")
def read_root():
    return {"message": "Welcome to Nambikkai Support Backend API"}


# Auth Endpoints
@app.post("/api/auth/signup", response_model=schemas.User)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    db_user = models.User(
        full_name=user.full_name, email=user.email, password=user.password, role=user.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@app.post("/api/auth/login", response_model=schemas.LoginResponse)
def login(
    user: schemas.UserCreate, db: Session = Depends(get_db)
):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if not db_user or db_user.password != user.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    return {"user": db_user}


# NGO Endpoints
@app.get("/api/ngos", response_model=List[schemas.NGO])
def get_ngos(db: Session = Depends(get_db)):
    return db.query(models.NGO).all()


@app.get("/api/ngos/{ngo_id}", response_model=schemas.NGO)
def get_ngo(ngo_id: int, db: Session = Depends(get_db)):
    ngo = db.query(models.NGO).filter(models.NGO.id == ngo_id).first()
    if not ngo:
        raise HTTPException(status_code=404, detail="NGO not found")
    return ngo


# Lawyer Endpoints
@app.get("/api/lawyers", response_model=List[schemas.Lawyer])
def get_lawyers(db: Session = Depends(get_db)):
    return db.query(models.Lawyer).all()


@app.get("/api/lawyers/{lawyer_id}", response_model=schemas.Lawyer)
def get_lawyer(lawyer_id: int, db: Session = Depends(get_db)):
    lawyer = db.query(models.Lawyer).filter(models.Lawyer.id == lawyer_id).first()
    if not lawyer:
        raise HTTPException(status_code=404, detail="Lawyer not found")
    return lawyer


# Appointment Endpoints
@app.post("/api/appointments", response_model=schemas.Appointment)
def create_appointment(
    appointment: schemas.AppointmentCreate, db: Session = Depends(get_db)
):
    db_appointment = models.Appointment(**appointment.dict())
    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)
    return db_appointment


@app.get("/api/appointments/all", response_model=List[schemas.Appointment])
def get_appointments(
    email: Optional[str] = None,
    provider_name: Optional[str] = None,
    appointment_type: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(models.Appointment)
    if email:
        query = query.filter(models.Appointment.email == email)
    if provider_name:
        query = query.filter(models.Appointment.provider_name == provider_name)
    if appointment_type:
        query = query.filter(models.Appointment.appointment_type == appointment_type)
    return query.all()


@app.get("/api/appointments/ngo/{ngo_id}", response_model=List[schemas.Appointment])
def get_appointments_by_ngo(ngo_id: int, db: Session = Depends(get_db)):
    ngo = db.query(models.NGO).filter(models.NGO.id == ngo_id).first()
    if not ngo:
        raise HTTPException(status_code=404, detail="NGO not found")
    return (
        db.query(models.Appointment)
        .filter(
            models.Appointment.appointment_type == "NGO",
            models.Appointment.provider_name == ngo.name,
        )
        .all()
    )


@app.get(
    "/api/appointments/lawyer/{lawyer_id}", response_model=List[schemas.Appointment]
)
def get_appointments_by_lawyer(lawyer_id: int, db: Session = Depends(get_db)):
    lawyer = db.query(models.Lawyer).filter(models.Lawyer.id == lawyer_id).first()
    if not lawyer:
        raise HTTPException(status_code=404, detail="Lawyer not found")
    return (
        db.query(models.Appointment)
        .filter(
            models.Appointment.appointment_type == "LAWYER",
            models.Appointment.provider_name == lawyer.name,
        )
        .all()
    )


@app.put("/api/appointments/{appointment_id}", response_model=schemas.Appointment)
def update_appointment(
    appointment_id: int, status: str, db: Session = Depends(get_db)
):
    db_appointment = (
        db.query(models.Appointment)
        .filter(models.Appointment.id == appointment_id)
        .first()
    )
    if not db_appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    db_appointment.status = status
    db.commit()
    db.refresh(db_appointment)
    return db_appointment


@app.delete("/api/appointments/{appointment_id}")
def delete_appointment(appointment_id: int, db: Session = Depends(get_db)):
    db_appointment = (
        db.query(models.Appointment)
        .filter(models.Appointment.id == appointment_id)
        .first()
    )
    if not db_appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    db.delete(db_appointment)
    db.commit()
    return {"message": "Appointment deleted successfully"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
