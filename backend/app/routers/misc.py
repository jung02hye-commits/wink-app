"""홈 요약 · 마이윙크 · UT(사용성 테스트) 도구"""
import csv
import io

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import serializers as S
from ..db import KST, get_db
from ..models import Lens, LensLog, Reservation, UTEvent
from ..seed import USER_NAME, reset_and_seed
from .record import active_session

router = APIRouter(prefix="/api", tags=["misc"])


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/home")
def home(db: Session = Depends(get_db)):
    lenses = db.query(Lens).all()
    in_use = next((l for l in lenses if l.status == "사용 중"), None)
    s = active_session(db)
    return {
        "user_name": USER_NAME,
        "store_name": "OO안경 신촌점",
        "counts": {
            "사용 중": sum(1 for l in lenses if l.status == "사용 중"),
            "미개봉": sum(1 for l in lenses if l.status == "미개봉"),
            "사용 완료": sum(1 for l in lenses if l.status == "사용 완료"),
        },
        "in_use": S.lens(in_use) if in_use else None,
        "wear": S.wear(s) if s else None,
        "log_count": db.query(LensLog).count(),
    }


@router.get("/me")
def me(db: Session = Depends(get_db)):
    res = db.query(Reservation).order_by(Reservation.created_at.desc()).all()
    return {
        "name": f"정{USER_NAME}",
        "store_name": "OO안경 신촌점",
        "eye": {"sph_left": "-3.25", "sph_right": "-3.00", "eye_color": "밝은 갈색", "tone": "웜톤",
                "note": "건조함 잦음"},
        "reservations": [S.reservation(r) for r in res],
        "stats": {"예약": len(res), "쿠폰": 3, "리뷰": db.query(LensLog).count(), "좋아요": 12},
    }


# ---------- UT ----------
class EventIn(BaseModel):
    tester: str = Field(max_length=40)
    name: str = Field(max_length=80)
    path: str = Field("", max_length=200)
    detail: str = Field("", max_length=500)


@router.post("/ut/events")
def log_event(body: EventIn, db: Session = Depends(get_db)):
    db.add(UTEvent(**body.model_dump()))
    db.commit()
    return {"ok": True}


@router.get("/ut/events.csv")
def export_events(db: Session = Depends(get_db)):
    rows = db.query(UTEvent).order_by(UTEvent.created_at).all()
    buf = io.StringIO()
    buf.write("﻿")  # 엑셀에서 한글 깨짐 방지
    w = csv.writer(buf)
    w.writerow(["time", "tester", "event", "path", "detail"])
    for r in rows:
        w.writerow([r.created_at.astimezone(KST).strftime("%Y-%m-%d %H:%M:%S"),
                    r.tester, r.name, r.path, r.detail])
    buf.seek(0)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=ut_events.csv"})


@router.post("/ut/reset")
def reset():
    """테스트 데이터를 처음 상태로 되돌린다 (UT 참여자가 바뀔 때)"""
    reset_and_seed()
    return {"ok": True}
