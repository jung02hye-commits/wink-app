import os
import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .db import engine
from .routers import catalog, misc, record
from .seed import ensure_seeded

app = FastAPI(title="WINC API", description="윙크 리디자인 UT용 백엔드", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog.router)
app.include_router(record.router)
app.include_router(misc.router)


@app.on_event("startup")
def startup():
    # DB가 뜰 때까지 잠깐 기다린 뒤 테이블 생성 + 초기 데이터
    for _ in range(30):
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            break
        except Exception:
            time.sleep(1)
    ensure_seeded()
