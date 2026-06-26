from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.core.config import settings
from app.db.mongodb import connect_to_mongo, close_mongo_connection
from app.api.routes import threats
from app.api.routes.threats import load_model


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handles startup and shutdown events using the modern lifespan pattern."""
    # --- Startup ---
    await connect_to_mongo()
    load_model()          # Load Isolation Forest model into memory
    yield
    # --- Shutdown ---
    await close_mongo_connection()


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI-powered Cyber Resilience Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

# Include Routers
app.include_router(threats.router, prefix="/api/v1/threats", tags=["Threats"])


@app.get("/", tags=["Health"])
async def root():
    return {"message": "AI Cyber Resilience Platform API is running", "status": "ok"}