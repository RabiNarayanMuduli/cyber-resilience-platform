from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Cyber Resilience Platform"
    MONGODB_URL: str
    DATABASE_NAME: str
    GROQ_API_KEY: str

    class Config:
        env_file = ".env"

settings = Settings()