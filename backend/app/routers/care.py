"""눈 사진 체크(가짜 AI 분석) · 증상 맞춤 안약 · 근처 약국 — Figma 2-6 ~ 2-8, E-1~3, P-1~2

※ UT용 시뮬레이션이에요. 실제 이미지 분석은 하지 않고, 사용자가 기록한 증상과
  오늘 착용 시간으로 결과를 만든다. 의료 진단이 아님을 화면에 함께 안내한다.
"""
import random
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..db import KST, get_db, now
from ..models import EyePhoto, WearSession
from .record import active_session

router = APIRouter(prefix="/api", tags=["care"])

EYE_DROPS = [
    {
        "id": "A",
        "name": "제품 A · 인공눈물",
        "image": "/images/drop-vial.jpg",
        "kind": "인공눈물",
        "while_wearing": True,
        "tags": ["착용 중 OK", "무보존제", "1회용"],
        "targets": ["건조함", "뻑뻑함"],
        "summary": "건조함 · 뻑뻑함 완화 · 가벼운 사용감. 개봉 후 당일 사용, 휴대하기 좋아요.",
        "when": "렌즈를 낀 채로 눈이 건조하거나 뻑뻑할 때",
        "how": "1회 1~2방울 · 하루 여러 번 사용할 수 있어요",
        "caution": ["개봉한 1회용 용기는 당일 사용 후 버려요", "용기 끝이 눈이나 손에 닿지 않게 해요"],
        "price": "약 6,000원대",
    },
    {
        "id": "B",
        "name": "제품 B · 인공눈물",
        "image": "/images/drop-bottle.jpg",
        "kind": "인공눈물",
        "while_wearing": True,
        "tags": ["착용 중 OK", "다회용"],
        "targets": ["건조함", "뻑뻑함", "이물감"],
        "summary": "다회용이라 경제적이에요. 사용 기한(개봉 후 약 1개월)은 렌즈 보관함에서 함께 관리해요.",
        "when": "하루에 여러 번 넣어야 할 만큼 자주 건조할 때",
        "how": "1회 1~2방울 · 개봉 후 약 1개월 안에 사용",
        "caution": ["개봉일을 기록해 두고 기한이 지나면 버려요", "다른 사람과 같이 쓰지 않아요"],
        "price": "약 8,000원대",
    },
    {
        "id": "C",
        "name": "충혈 완화 안약",
        "image": "/images/drop-bottle.jpg",
        "kind": "충혈 완화",
        "while_wearing": False,
        "tags": ["렌즈 뺀 뒤", "장기 사용 주의"],
        "targets": ["충혈"],
        "summary": "렌즈를 낀 채로 사용하지 마세요. 렌즈를 뺀 뒤 일시적인 충혈 완화에 써요.",
        "when": "렌즈를 뺀 뒤 눈의 충혈이 신경 쓰일 때",
        "how": "렌즈를 빼고 1~2방울 · 15분 뒤 렌즈 착용",
        "caution": ["오래 계속 쓰면 오히려 충혈이 심해질 수 있어요", "충혈이 3일 이상 이어지면 안과 상담을 받아요"],
        "price": "약 9,000원대",
    },
]

PHARMACIES = [
    {"id": "P1", "name": "OO약국", "distance": "350m", "open": "영업 중 (~22:00)",
     "stock": {"A": "재고 있음", "B": "재고 있음", "C": "재고 있음"},
     "address": "서울 서대문구 신촌로 OO", "phone": "02-000-0000", "walk": "도보 5분"},
    {"id": "P2", "name": "△△약국", "distance": "600m", "open": "영업 중 (~21:00)",
     "stock": {"A": "재고 확인 필요", "B": "재고 있음", "C": "재고 확인 필요"},
     "address": "서울 서대문구 연세로 OO", "phone": "02-000-0001", "walk": "도보 9분"},
]


class PhotoIn(BaseModel):
    symptoms: list[str] = []
    feeling: str | None = None
    has_photo: bool = True


def today_wear_minutes(db: Session) -> int:
    today = now().date()
    since = datetime.combine(today, datetime.min.time(), tzinfo=KST)
    total = 0
    for s in db.query(WearSession).filter(WearSession.started_at >= since).all():
        end = s.ended_at or now()
        total += int((end - s.started_at).total_seconds() // 60)
    return total


@router.post("/eye-photos")
def analyze(body: PhotoIn, db: Session = Depends(get_db)):
    sym = set(body.symptoms)
    minutes = today_wear_minutes(db)
    score = 22
    score += 28 if "충혈" in sym else 0
    score += 10 if sym & {"건조함", "뻑뻑함"} else 0
    score += 8 if "이물감" in sym else 0
    score += {"아픔": 14, "불편": 8, "보통": 3}.get(body.feeling or "", 0)
    score += min(16, max(0, (minutes - 480) // 8))  # 권장 시간 초과분
    score += random.randint(-4, 4)
    score = max(8, min(96, score))
    level = "낮음" if score < 40 else "보통" if score < 70 else "높음"
    redness = {"낮음": "낮음 · 거의 보이지 않음", "보통": "보통 · 흰자 바깥쪽",
               "높음": "높음 · 흰자 전체적으로"}[level]
    dryness = "약간 · 눈물막 반사가 고르지 않음" if sym & {"건조함", "뻑뻑함"} or minutes > 480 \
        else "거의 없음 · 눈물막이 고른 편"
    p = EyePhoto(side="양쪽 눈", score=score, level=level, redness=redness, dryness=dryness,
                 swelling="거의 없음", symptoms=sorted(sym))
    db.add(p)
    db.commit()
    db.refresh(p)
    return photo_out(p, db)


def photo_out(p: EyePhoto, db: Session) -> dict:
    # 지난 기록 비교 (이전 사진 2개 + 오늘)
    prev = (db.query(EyePhoto).filter(EyePhoto.id != p.id, EyePhoto.saved.is_(True))
            .order_by(EyePhoto.created_at.desc()).limit(2).all())
    history = [{"label": x.created_at.astimezone(KST).strftime("%m.%d"), "score": x.score} for x in reversed(prev)]
    if len(history) < 2:  # UT 시나리오 기본값
        history = [{"label": "월", "score": 30}, {"label": "화", "score": 78}][: 2 - len(history)] + history
    history.append({"label": "오늘", "score": p.score})
    return {
        "id": p.id, "side": p.side, "score": p.score, "level": p.level, "redness": p.redness,
        "dryness": p.dryness, "swelling": p.swelling, "symptoms": p.symptoms, "saved": p.saved,
        "created_at": p.created_at.isoformat(), "history": history,
    }


@router.get("/eye-photos/{pid}")
def get_photo(pid: int, db: Session = Depends(get_db)):
    p = db.get(EyePhoto, pid)
    if not p:
        raise HTTPException(404, "분석 결과를 찾을 수 없어요")
    return photo_out(p, db)


@router.post("/eye-photos/{pid}/save")
def save_photo(pid: int, db: Session = Depends(get_db)):
    p = db.get(EyePhoto, pid)
    if not p:
        raise HTTPException(404, "분석 결과를 찾을 수 없어요")
    p.saved = True
    db.commit()
    return photo_out(p, db)


@router.get("/eye-drops")
def eye_drops(photo_id: int | None = None, db: Session = Depends(get_db)):
    p = db.get(EyePhoto, photo_id) if photo_id else None
    sym = set(p.symptoms) if p else set()
    level = p.level if p else None
    wearing = active_session(db) is not None

    def rank(d):  # 기록한 증상과 맞는 제품을 위로
        return -len(sym & set(d["targets"]))

    drops = sorted(EYE_DROPS, key=rank)
    chips = []
    if level:
        chips.append(f"충혈 {level}")
    dry = [s for s in ("건조함", "뻑뻑함") if s in sym]
    if dry:
        chips.append(" · ".join(dry))
    chips.append("렌즈 착용 중" if wearing else "렌즈 뺀 상태")
    see_doctor = bool(p and p.level == "높음")
    return {"chips": chips, "wearing": wearing, "drops": drops, "pharmacies": PHARMACIES,
            "see_doctor": see_doctor}
