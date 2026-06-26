from pydantic_settings import BaseSettings

import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Cyber Resilience Platform"
    MONGODB_URL: str
    DATABASE_NAME: str
    GROQ_API_KEY: str

    class Config:
        env_file = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), ".env")
        extra = "ignore"

settings = Settings()