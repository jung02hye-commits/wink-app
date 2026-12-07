"""스토어 · 상품 · 매장 · 도수 · 픽업 예약"""
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import serializers as S
from ..db import get_db, now
from ..models import EyeInfo, Lens, Product, Reservation, Store

router = APIRouter(prefix="/api", tags=["catalog"])

# 근시도수(SPH) 목록. 바로드림 = 오늘 매장에서 바로 받을 수 있는 도수
SPH_VALUES = ["0.00", "-0.50", "-0.75", "-1.00", "-1.25", "-1.50", "-1.75", "-2.00", "-2.25",
              "-2.50", "-2.75", "-3.00", "-3.25", "-3.50", "-3.75", "-4.00", "-4.25", "-4.50",
              "-4.75", "-5.00", "-5.50", "-6.00", "-6.50", "-7.00", "-7.50", "-8.00"]


@router.get("/products")
def list_products(cycle: str | None = None, q: str | None = None, sort: str = "recommend",
                  db: Session = Depends(get_db)):
    query = db.query(Product)
    if cycle and cycle != "전체":
        query = query.filter(Product.cycle == cycle)
    if q:
        like = f"%{q}%"
        query = query.filter((Product.name.ilike(like)) | (Product.brand.ilike(like))
                             | (Product.color_family.ilike(like)))
    items = query.all()
    if sort == "price":
        items.sort(key=lambda p: p.price)
    elif sort == "rating":
        items.sort(key=lambda p: -p.rating)
    else:  # 추천순 = 리뷰 많은 순
        items.sort(key=lambda p: -p.review_count)
    return [S.product(p) for p in items]


@router.get("/products/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "상품을 찾을 수 없어요")
    return S.product(p)


@router.get("/stores")
def list_stores(db: Session = Depends(get_db)):
    return [S.store(s) for s in db.query(Store).order_by(Store.id).all()]


# 난시: 원주(CYL)와 축(AXIS)
CYL_VALUES = ["-0.75", "-1.25", "-1.75", "-2.25"]
AXIS_VALUES = [str(a) for a in range(10, 181, 10)]


@router.get("/sph-options")
def sph_options():
    # 고도수는 주문 후 수령(3일 소요)
    return [{"value": v, "instant": float(v) >= -6.0} for v in SPH_VALUES]


@router.get("/power-options")
def power_options():
    """도수 선택지: 근시(SPH) + 난시 원주(CYL) · 축(AXIS)"""
    return {
        "sph": sph_options(),
        # 난시 렌즈는 매장 재고가 적어 -1.75 이상은 주문 후 수령
        "cyl": [{"value": v, "instant": float(v) > -1.75} for v in CYL_VALUES],
        "axis": [{"value": v, "instant": True} for v in AXIS_VALUES],
    }


@router.get("/pickup-dates")
def pickup_dates():
    today = now().date()
    return [(today + timedelta(days=i)).isoformat() for i in range(0, 3)]


class ReservationIn(BaseModel):
    product_id: int
    store_id: int
    sph_left: str
    sph_right: str
    cyl_left: str | None = None
    cyl_right: str | None = None
    axis_left: str | None = None
    axis_right: str | None = None
    quantity: int = Field(1, ge=1, le=10)
    pickup_date: date
    save_to_eye_info: bool = False  # 바꾼 도수를 내 눈 정보에도 저장


@router.post("/reservations")
def create_reservation(body: ReservationIn, db: Session = Depends(get_db)):
    if body.sph_left not in SPH_VALUES or body.sph_right not in SPH_VALUES:
        raise HTTPException(400, "도수를 선택해 주세요")
    for cyl, axis in ((body.cyl_left, body.axis_left), (body.cyl_right, body.axis_right)):
        if cyl and (cyl not in CYL_VALUES or axis not in AXIS_VALUES):
            raise HTTPException(400, "난시는 원주와 축을 모두 선택해 주세요")
    product = db.get(Product, body.product_id)
    store = db.get(Store, body.store_id)
    if not product or not store:
        raise HTTPException(404, "상품 또는 매장을 찾을 수 없어요")
    data = body.model_dump(exclude={"save_to_eye_info"})
    # 원주가 없으면 축도 비움
    if not data["cyl_left"]:
        data["axis_left"] = None
    if not data["cyl_right"]:
        data["axis_right"] = None
    r = Reservation(**data)
    db.add(r)
    power = {k: data[k] for k in ("sph_left", "sph_right", "cyl_left", "cyl_right", "axis_left", "axis_right")}
    # UT 편의: 예약한 렌즈를 바로 보관함(미개봉)에 등록 → 픽업 후 흐름을 이어서 테스트할 수 있게
    db.add(Lens(product_id=product.id, store_id=store.id, status="미개봉", quantity=body.quantity,
                pickup_date=body.pickup_date, **power))
    if body.save_to_eye_info:
        info = db.query(EyeInfo).first()
        if info:
            for k, v in power.items():
                setattr(info, k, v)
    db.commit()
    db.refresh(r)
    return S.reservation(r)


@router.get("/reservations")
def list_reservations(db: Session = Depends(get_db)):
    rows = db.query(Reservation).order_by(Reservation.created_at.desc()).all()
    return [S.reservation(r) for r in rows]


@router.get("/reservations/{rid}")
def get_reservation(rid: int, db: Session = Depends(get_db)):
    r = db.get(Reservation, rid)
    if not r:
        raise HTTPException(404, "예약을 찾을 수 없어요")
    out = S.reservation(r)
    # 이 예약으로 보관함에 들어간 렌즈 (예약 완료 화면의 '받았어요 · 개봉하기' 버튼용)
    lens = (db.query(Lens).filter(Lens.product_id == r.product_id, Lens.pickup_date == r.pickup_date,
                                  Lens.sph_left == r.sph_left).order_by(Lens.id.desc()).first())
    out["lens_id"] = lens.id if lens else None
    out["lens_status"] = lens.status if lens else None
    return out
