from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .routes import auth, documents, admin

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Vaulty Secure Vault")

# CORS for Frontend
origins = [
    "http://localhost:5173", # Vite default
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(admin.router)

@app.get("/")
def read_root():
    return {"message": "Vaulty API is running securely."}
