import os
import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .db import engine
from .routers import care, catalog, misc, record
from .seed import ensure_seeded

app = FastAPI(title="WINC API", description="윙크 리디자인 UT용 백엔드", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3100,http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog.router)
app.include_router(record.router)
app.include_router(misc.router)
app.include_router(care.router)


@app.on_event("startup")
def startup():
    # DB가 뜰 때까지 기다린 뒤(최대 2분) 테이블 생성 + 초기 데이터
    last_error = None
    for _ in range(60):
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            ensure_seeded()
            return
        except Exception as e:  # DB가 아직 준비 안 됨 → 2초 후 다시
            last_error = e
            print(f"[startup] DB 연결 대기 중... ({e.__class__.__name__})", flush=True)
            time.sleep(2)
    raise RuntimeError(f"DB에 연결하지 못했어요: {last_error}")
