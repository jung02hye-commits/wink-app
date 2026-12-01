"""DB 객체 → JSON(dict) 변환"""
from datetime import date

from .db import now
from .models import CYCLE_DAYS, EyeCheck, Lens, LensLog, Product, Reservation, Store, WearSession


def product(p: Product) -> dict:
    return {
        "id": p.id,
        "brand": p.brand,
        "name": p.name,
        "cycle": p.cycle,
        "price": p.price,
        "rating": p.rating,
        "review_count": p.review_count,
        "color_hex": p.color_hex,
        "color_family": p.color_family,
        "water_content": p.water_content,
        "material": p.material,
        "diameter": p.diameter,
        "graphic_diameter": p.graphic_diameter,
        "dk": p.dk,
        "is_new": p.is_new,
        "best_rank": p.best_rank,
        "review_summary": p.review_summary or {},
    }


def store(s: Store) -> dict:
    return {"id": s.id, "name": s.name, "distance": s.distance, "benefit": s.benefit}


def reservation(r: Reservation) -> dict:
    return {
        "id": r.id,
        "product": product(r.product),
        "store": store(r.store),
        "sph_left": r.sph_left,
        "sph_right": r.sph_right,
        "quantity": r.quantity,
        "pickup_date": r.pickup_date.isoformat(),
        "status": r.status,
        "created_at": r.created_at.isoformat(),
    }


def d_day(target: date | None) -> int | None:
    if not target:
        return None
    return (target - now().date()).days


def lens(l: Lens) -> dict:
    return {
        "id": l.id,
        "product": product(l.product),
        "store": store(l.store) if l.store else None,
        "status": l.status,
        "sph_left": l.sph_left,
        "sph_right": l.sph_right,
        "quantity": l.quantity,
        "pickup_date": l.pickup_date.isoformat() if l.pickup_date else None,
        "opened_at": l.opened_at.isoformat() if l.opened_at else None,
        "replace_at": l.replace_at.isoformat() if l.replace_at else None,
        "d_day": d_day(l.replace_at),
        "cycle_days": CYCLE_DAYS.get(l.product.cycle, 30),
    }


def wear(s: WearSession) -> dict:
    end = s.ended_at or now()
    minutes = int((end - s.started_at).total_seconds() // 60)
    return {
        "id": s.id,
        "lens": lens(s.lens),
        "started_at": s.started_at.isoformat(),
        "ended_at": s.ended_at.isoformat() if s.ended_at else None,
        "recommended_hours": s.recommended_hours,
        "minutes": max(minutes, 0),
        "active": s.ended_at is None,
    }


def eye_check(e: EyeCheck) -> dict:
    return {
        "id": e.id,
        "session_id": e.session_id,
        "feeling": e.feeling,
        "symptoms": e.symptoms or [],
        "memo": e.memo,
        "created_at": e.created_at.isoformat(),
    }


def lens_log(g: LensLog) -> dict:
    return {
        "id": g.id,
        "lens_id": g.lens_id,
        "product": product(g.product),
        "period": g.period,
        "rating": g.rating,
        "comfort": g.comfort,
        "comfy_hours": g.comfy_hours,
        "issues": g.issues or [],
        "color_satisfaction": g.color_satisfaction,
        "repurchase": g.repurchase,
        "memo": g.memo,
        "wear_count": g.wear_count,
        "avg_hours": g.avg_hours,
        "discomfort_count": g.discomfort_count,
        "created_at": g.created_at.isoformat(),
    }
