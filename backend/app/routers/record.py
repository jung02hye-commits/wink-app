"""기록 탭: 보관함 · 착용(타이머/캘린더) · 눈 상태 · 렌즈 로그 · 로그 기반 추천"""
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import serializers as S
from ..db import KST, get_db, now
from ..models import CYCLE_DAYS, EyeCheck, Lens, LensLog, Product, WearSession

router = APIRouter(prefix="/api", tags=["record"])


# ---------- 보관함 ----------
@router.get("/lenses")
def list_lenses(db: Session = Depends(get_db)):
    order = {"사용 중": 0, "미개봉": 1, "사용 완료": 2}
    rows = db.query(Lens).all()
    # 방금 받은 렌즈를 맨 위에 → 사용 중 → 미개봉 → 사용 완료
    rows.sort(key=lambda l: (0 if S.is_new_lens(l) else 1, order.get(l.status, 9), -(l.id)))
    return [S.lens(l) for l in rows]


@router.get("/lenses/{lens_id}")
def get_lens(lens_id: int, db: Session = Depends(get_db)):
    l = db.get(Lens, lens_id)
    if not l:
        raise HTTPException(404, "렌즈를 찾을 수 없어요")
    return S.lens(l)


class OpenIn(BaseModel):
    opened_at: date | None = None


@router.post("/lenses/{lens_id}/open")
def open_lens(lens_id: int, body: OpenIn, db: Session = Depends(get_db)):
    l = db.get(Lens, lens_id)
    if not l:
        raise HTTPException(404, "렌즈를 찾을 수 없어요")
    if l.status != "미개봉":
        raise HTTPException(400, "이미 개봉한 렌즈예요")
    opened = body.opened_at or now().date()
    # 새 렌즈를 개봉하면 기존 사용 중 렌즈는 사용 완료로 넘어간다
    for other in db.query(Lens).filter(Lens.status == "사용 중").all():
        other.status = "사용 완료"
    l.status = "사용 중"
    l.opened_at = opened
    l.replace_at = opened + timedelta(days=CYCLE_DAYS.get(l.product.cycle, 30))
    db.commit()
    return S.lens(l)


# ---------- 착용 ----------
def active_session(db: Session) -> WearSession | None:
    return (db.query(WearSession).filter(WearSession.ended_at.is_(None))
            .order_by(WearSession.started_at.desc()).first())


@router.get("/wear/current")
def current_wear(db: Session = Depends(get_db)):
    s = active_session(db)
    return S.wear(s) if s else None


class WearStartIn(BaseModel):
    lens_id: int
    started_at: datetime | None = None  # 없으면 현재 시각


@router.post("/wear/start")
def start_wear(body: WearStartIn, db: Session = Depends(get_db)):
    if active_session(db):
        raise HTTPException(400, "이미 착용 중이에요. 먼저 착용을 종료해 주세요")
    l = db.get(Lens, body.lens_id)
    if not l or l.status == "사용 완료":
        raise HTTPException(400, "착용할 수 없는 렌즈예요")
    if l.status == "미개봉":  # 착용 시작 시 자동 개봉
        open_lens(l.id, OpenIn(), db)
    started = body.started_at or now()
    if started.tzinfo is None:
        started = started.replace(tzinfo=KST)
    s = WearSession(lens_id=l.id, started_at=started)
    db.add(s)
    db.commit()
    db.refresh(s)
    return S.wear(s)


@router.post("/wear/end")
def end_wear(db: Session = Depends(get_db)):
    s = active_session(db)
    if not s:
        raise HTTPException(400, "착용 중인 렌즈가 없어요")
    s.ended_at = now()
    db.commit()
    return S.wear(s)


@router.get("/wear/history")
def wear_history(days: int = 7, db: Session = Depends(get_db)):
    """최근 N일 착용 캘린더: 날짜별 착용 시간 + 그날 마지막 눈 상태"""
    today = now().date()
    start_day = today - timedelta(days=days - 1)
    since = datetime.combine(start_day, datetime.min.time(), tzinfo=KST)
    sessions = db.query(WearSession).filter(WearSession.started_at >= since).all()
    checks = db.query(EyeCheck).filter(EyeCheck.created_at >= since).all()
    out = []
    for i in range(days):
        d = start_day + timedelta(days=i)
        day_sessions = [s for s in sessions if s.started_at.astimezone(KST).date() == d]
        minutes = sum(S.wear(s)["minutes"] for s in day_sessions)
        day_checks = sorted([c for c in checks if c.created_at.astimezone(KST).date() == d],
                            key=lambda c: c.created_at)
        last = day_checks[-1] if day_checks else None
        out.append({
            "date": d.isoformat(),
            "minutes": minutes,
            "over": minutes > 8 * 60,
            "feeling": last.feeling if last else None,
            "symptoms": last.symptoms if last else [],
            "sessions": [{"started_at": s.started_at.isoformat(),
                          "ended_at": s.ended_at.isoformat() if s.ended_at else None,
                          "lens": s.lens.product.name} for s in day_sessions],
        })
    worn = [d for d in out if d["minutes"] > 0]
    summary = {
        "avg_hours": round(sum(d["minutes"] for d in worn) / 60 / len(worn), 1) if worn else 0,
        "over_days": sum(1 for d in out if d["over"]),
        "discomfort": sum(1 for d in out if d["feeling"] in ("불편", "아픔")),
    }
    return {"days": out, "summary": summary}


# ---------- 눈 상태 ----------
class EyeCheckIn(BaseModel):
    session_id: int | None = None
    feeling: str
    symptoms: list[str] = []
    memo: str = Field("", max_length=300)


@router.post("/eye-checks")
def create_eye_check(body: EyeCheckIn, db: Session = Depends(get_db)):
    if body.feeling not in ("편안", "괜찮음", "보통", "불편", "아픔"):
        raise HTTPException(400, "눈 느낌을 선택해 주세요")
    e = EyeCheck(**body.model_dump())
    db.add(e)
    db.commit()
    db.refresh(e)
    return S.eye_check(e)


@router.get("/eye-checks")
def list_eye_checks(db: Session = Depends(get_db)):
    rows = db.query(EyeCheck).order_by(EyeCheck.created_at.desc()).limit(30).all()
    return [S.eye_check(e) for e in rows]


# ---------- 렌즈 로그 ----------
def lens_summary(l: Lens, db: Session) -> dict:
    sessions = db.query(WearSession).filter(WearSession.lens_id == l.id,
                                            WearSession.ended_at.isnot(None)).all()
    days = {s.started_at.astimezone(KST).date() for s in sessions}
    minutes = [S.wear(s)["minutes"] for s in sessions]
    ids = [s.id for s in sessions]
    checks = db.query(EyeCheck).filter(EyeCheck.session_id.in_(ids)).all() if ids else []
    symptom_count: dict[str, int] = {}
    for c in checks:
        for sym in c.symptoms or []:
            symptom_count[sym] = symptom_count.get(sym, 0) + 1
    return {
        "wear_days": len(days),
        "avg_hours": round(sum(minutes) / 60 / len(minutes), 1) if minutes else 0,
        "discomfort_count": sum(1 for c in checks if c.feeling in ("불편", "아픔")),
        "frequent_symptoms": sorted(symptom_count, key=lambda k: -symptom_count[k])[:3],
    }


@router.get("/logs/target")
def log_target(db: Session = Depends(get_db)):
    """로그를 쓸 렌즈: 사용 중 렌즈(교체일 도래) → 없으면 로그 없는 사용 완료 렌즈"""
    logged = {g.lens_id for g in db.query(LensLog).all()}
    l = db.query(Lens).filter(Lens.status == "사용 중").first()
    if not l:
        l = next((x for x in db.query(Lens).filter(Lens.status == "사용 완료")
                  .order_by(Lens.id.desc()).all() if x.id not in logged), None)
    if not l:
        return None
    return {"lens": S.lens(l), "summary": lens_summary(l, db)}


@router.get("/logs")
def list_logs(filter: str = "전체", sort: str = "latest", db: Session = Depends(get_db)):
    rows = db.query(LensLog).all()
    if filter == "재구매 O":
        rows = [g for g in rows if g.repurchase]
    elif filter == "재구매 X":
        rows = [g for g in rows if not g.repurchase]
    elif filter in ("원데이", "2주", "한달"):
        rows = [g for g in rows if g.product.cycle == filter]
    if sort == "rating_desc":
        rows.sort(key=lambda g: (-g.rating, -g.created_at.timestamp()))
    elif sort == "rating_asc":
        rows.sort(key=lambda g: (g.rating, -g.created_at.timestamp()))
    else:
        rows.sort(key=lambda g: -g.created_at.timestamp())
    return [S.lens_log(g) for g in rows]


@router.get("/logs/{log_id}")
def get_log(log_id: int, db: Session = Depends(get_db)):
    g = db.get(LensLog, log_id)
    if not g:
        raise HTTPException(404, "렌즈 기록을 찾을 수 없어요")
    return S.lens_log(g)


class LogIn(BaseModel):
    lens_id: int
    rating: int = Field(ge=1, le=5)
    comfort: str
    comfy_hours: str
    issues: list[str] = []
    color_satisfaction: str
    repurchase: bool
    memo: str = Field("", max_length=100)


@router.post("/logs")
def create_log(body: LogIn, db: Session = Depends(get_db)):
    l = db.get(Lens, body.lens_id)
    if not l:
        raise HTTPException(404, "렌즈를 찾을 수 없어요")
    summ = lens_summary(l, db)
    days_used = (now().date() - l.opened_at).days if l.opened_at else 0
    period = f"{l.product.cycle}용 · {max(days_used, 1)}일 사용" if l.product.cycle != "원데이" \
        else f"원데이 · {summ['wear_days']}회 착용"
    g = LensLog(
        lens_id=l.id, product_id=l.product_id, period=period, rating=body.rating,
        comfort=body.comfort, comfy_hours=body.comfy_hours, issues=body.issues,
        color_satisfaction=body.color_satisfaction, repurchase=body.repurchase, memo=body.memo,
        wear_count=summ["wear_days"], avg_hours=summ["avg_hours"],
        discomfort_count=summ["discomfort_count"],
    )
    l.status = "사용 완료"
    # 진행 중인 착용이 이 렌즈라면 종료
    s = active_session(db)
    if s and s.lens_id == l.id:
        s.ended_at = now()
    db.add(g)
    db.commit()
    db.refresh(g)
    return S.lens_log(g)


@router.get("/recommendations")
def recommendations(base_log_id: int | None = None, db: Session = Depends(get_db)):
    """로그 기반 추천: 기준 로그(없으면 별점 가장 높은 로그)와 같은 색 계열, 다른 상품"""
    logs = db.query(LensLog).all()
    base = db.get(LensLog, base_log_id) if base_log_id else max(logs, key=lambda g: g.rating, default=None)
    if not base:
        return {"base": None, "items": []}
    used = {g.product_id for g in logs}
    cands = [p for p in db.query(Product).all() if p.id not in used]
    bp = base.product

    def similarity(p: Product) -> int:
        def rgb(h):
            h = h.lstrip("#")
            return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
        a, b = rgb(bp.color_hex), rgb(p.color_hex)
        dist = sum((x - y) ** 2 for x, y in zip(a, b)) ** 0.5
        return max(0, round(100 - dist / 4.4))

    scored = sorted(cands, key=lambda p: (p.color_family != bp.color_family, -similarity(p), -p.rating))
    items = []
    for p in scored[:3]:
        reasons = []
        if p.color_family == bp.color_family:
            reasons.append(f"{bp.name}처럼 자연스러운 {p.color_family} 계열이에요")
        if p.water_content >= 50:
            reasons.append("함수율이 높아 오래 껴도 촉촉해요")
        if p.material != bp.material:
            reasons.append(f"소재가 달라요({p.material})")
        items.append({"product": S.product(p), "similarity": similarity(p), "reasons": reasons})
    return {"base": S.lens_log(base), "items": items}
