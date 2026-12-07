from datetime import date, datetime
from typing import Optional

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base, now

# 착용 주기별 교체 일수 / 권장 착용 시간
CYCLE_DAYS = {"원데이": 1, "2주": 14, "한달": 30}
RECOMMENDED_HOURS = 8


class Store(Base):
    __tablename__ = "stores"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    distance: Mapped[str] = mapped_column(String(20), default="")
    benefit: Mapped[str] = mapped_column(String(120), default="")


class Product(Base):
    __tablename__ = "products"
    id: Mapped[int] = mapped_column(primary_key=True)
    brand: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(80))
    cycle: Mapped[str] = mapped_column(String(10))  # 원데이 / 2주 / 한달
    price: Mapped[int] = mapped_column(Integer)
    rating: Mapped[float] = mapped_column(Float)
    review_count: Mapped[int] = mapped_column(Integer)
    color_hex: Mapped[str] = mapped_column(String(10))
    color_family: Mapped[str] = mapped_column(String(20))
    water_content: Mapped[int] = mapped_column(Integer)
    material: Mapped[str] = mapped_column(String(40))
    diameter: Mapped[float] = mapped_column(Float)
    graphic_diameter: Mapped[float] = mapped_column(Float)
    dk: Mapped[int] = mapped_column(Integer, default=30)
    is_new: Mapped[bool] = mapped_column(Boolean, default=False)
    best_rank: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    review_summary: Mapped[dict] = mapped_column(JSON, default=dict)


class Reservation(Base):
    __tablename__ = "reservations"
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    store_id: Mapped[int] = mapped_column(ForeignKey("stores.id"))
    sph_left: Mapped[str] = mapped_column(String(8))
    sph_right: Mapped[str] = mapped_column(String(8))
    cyl_left: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)  # 난시 원주
    cyl_right: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    axis_left: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)  # 난시 축
    axis_right: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    pickup_date: Mapped[date] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="예약 완료")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    product: Mapped[Product] = relationship()
    store: Mapped[Store] = relationship()


class Lens(Base):
    """기록 › 보관함에 등록된 렌즈"""

    __tablename__ = "lenses"
    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    store_id: Mapped[Optional[int]] = mapped_column(ForeignKey("stores.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(10), default="미개봉")  # 미개봉 / 사용 중 / 사용 완료
    sph_left: Mapped[str] = mapped_column(String(8))
    sph_right: Mapped[str] = mapped_column(String(8))
    cyl_left: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    cyl_right: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    axis_left: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    axis_right: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    pickup_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    opened_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    replace_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    product: Mapped[Product] = relationship()
    store: Mapped[Optional[Store]] = relationship()


class EyeInfo(Base):
    """마이윙크 › 내 눈 정보 (예약할 때 도수 기본값으로 쓰임)"""

    __tablename__ = "eye_info"
    id: Mapped[int] = mapped_column(primary_key=True)
    sph_left: Mapped[str] = mapped_column(String(8), default="-3.25")
    sph_right: Mapped[str] = mapped_column(String(8), default="-3.00")
    cyl_left: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    cyl_right: Mapped[Optional[str]] = mapped_column(String(8), nullable=True)
    axis_left: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    axis_right: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    eye_color: Mapped[str] = mapped_column(String(20), default="밝은 갈색")
    tone: Mapped[str] = mapped_column(String(20), default="웜톤")
    note: Mapped[str] = mapped_column(String(60), default="건조함 잦음")


class WearSession(Base):
    __tablename__ = "wear_sessions"
    id: Mapped[int] = mapped_column(primary_key=True)
    lens_id: Mapped[int] = mapped_column(ForeignKey("lenses.id"))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    recommended_hours: Mapped[int] = mapped_column(Integer, default=RECOMMENDED_HOURS)

    lens: Mapped[Lens] = relationship()


class EyeCheck(Base):
    __tablename__ = "eye_checks"
    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[Optional[int]] = mapped_column(ForeignKey("wear_sessions.id"), nullable=True)
    feeling: Mapped[str] = mapped_column(String(10))  # 편안 / 괜찮음 / 보통 / 불편 / 아픔
    symptoms: Mapped[list] = mapped_column(JSON, default=list)
    memo: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class LensLog(Base):
    """렌즈 로그 (다 쓴 렌즈 리뷰)"""

    __tablename__ = "lens_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    lens_id: Mapped[Optional[int]] = mapped_column(ForeignKey("lenses.id"), nullable=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    period: Mapped[str] = mapped_column(String(40), default="")
    rating: Mapped[int] = mapped_column(Integer)
    comfort: Mapped[str] = mapped_column(String(20))
    comfy_hours: Mapped[str] = mapped_column(String(20))
    issues: Mapped[list] = mapped_column(JSON, default=list)
    color_satisfaction: Mapped[str] = mapped_column(String(10))
    repurchase: Mapped[bool] = mapped_column(Boolean)
    memo: Mapped[str] = mapped_column(Text, default="")
    wear_count: Mapped[int] = mapped_column(Integer, default=0)
    avg_hours: Mapped[float] = mapped_column(Float, default=0)
    discomfort_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    product: Mapped[Product] = relationship()


class EyePhoto(Base):
    """사진으로 눈 체크 결과 (UT용 가짜 AI 분석)"""

    __tablename__ = "eye_photos"
    id: Mapped[int] = mapped_column(primary_key=True)
    side: Mapped[str] = mapped_column(String(10), default="오른쪽 눈")
    score: Mapped[int] = mapped_column(Integer)  # 충혈도 0~100
    level: Mapped[str] = mapped_column(String(10))  # 낮음 / 보통 / 높음
    redness: Mapped[str] = mapped_column(String(40))
    dryness: Mapped[str] = mapped_column(String(60))
    swelling: Mapped[str] = mapped_column(String(20))
    symptoms: Mapped[list] = mapped_column(JSON, default=list)
    saved: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class UTEvent(Base):
    """UT(사용성 테스트) 중 화면 이동·버튼 클릭 기록"""

    __tablename__ = "ut_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    tester: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(80))
    path: Mapped[str] = mapped_column(String(200), default="")
    detail: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
