"""홈 요약 · 마이윙크 · UT(사용성 테스트) 도구"""
import csv
import io

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import serializers as S
from ..db import KST, get_db
from ..models import EyeInfo, Lens, LensLog, Reservation, UTEvent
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
    # 방금 받은 렌즈 (개봉 안 한 최근 픽업) → 홈에 '개봉하기' 카드
    fresh = sorted([l for l in lenses if S.is_new_lens(l)], key=lambda l: -l.id)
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
        "new_lens": S.lens(fresh[0]) if fresh else None,
        "log_count": db.query(LensLog).count(),
    }


@router.get("/me")
def me(db: Session = Depends(get_db)):
    res = db.query(Reservation).order_by(Reservation.created_at.desc()).all()
    return {
        "name": f"정{USER_NAME}",
        "store_name": "OO안경 신촌점",
        "eye": S.eye_info(get_eye_info(db)),
        "reservations": [S.reservation(r) for r in res],
        "stats": {"예약": len(res), "쿠폰": 3, "리뷰": db.query(LensLog).count(), "좋아요": 12},
    }


# ---------- 내 눈 정보 ----------
def get_eye_info(db: Session) -> EyeInfo:
    info = db.query(EyeInfo).first()
    if not info:
        info = EyeInfo()
        db.add(info)
        db.commit()
        db.refresh(info)
    return info


@router.get("/eye-info")
def read_eye_info(db: Session = Depends(get_db)):
    return S.eye_info(get_eye_info(db))


class EyeInfoIn(BaseModel):
    sph_left: str
    sph_right: str
    cyl_left: str | None = None
    cyl_right: str | None = None
    axis_left: str | None = None
    axis_right: str | None = None


@router.put("/eye-info")
def update_eye_info(body: EyeInfoIn, db: Session = Depends(get_db)):
    info = get_eye_info(db)
    data = body.model_dump()
    if not data["cyl_left"]:
        data["axis_left"] = None
    if not data["cyl_right"]:
        data["axis_right"] = None
    for k, v in data.items():
        setattr(info, k, v)
    db.commit()
    return S.eye_info(info)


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
