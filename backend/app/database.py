import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '..', '.env'))
# Las credenciales se suministran únicamente desde el archivo .env local.
# SQLite permite ejecutar las pruebas sin exponer una cuenta de MySQL.
DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///./taller.db')
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
