"""UT용 초기 데이터. 앱 첫 실행 때와 '테스트 초기화' 때 다시 채워진다.

시나리오 기준: 정유나 님 / OO안경 신촌점 / OO 브라운 사용 중, 헤이즐 원데이 미개봉,
다 쓴 렌즈 로그 4개(Figma 3-3 렌즈 로그와 동일).
"""
from datetime import datetime, time, timedelta

from sqlalchemy import text
from sqlalchemy.orm import Session

from .db import KST, Base, engine, now
from .models import (
    CYCLE_DAYS,
    EyeCheck,
    EyeInfo,
    Lens,
    LensLog,
    Product,
    Reservation,
    Store,
    UTEvent,
    WearSession,
)

USER_NAME = "유나"

STORES = [
    dict(name="OO안경 신촌점", distance="350m", benefit="픽업 예약 시 렌즈통 증정 · 2+1 이벤트"),
    dict(name="OO안경 홍대점", distance="1.2km", benefit="첫 픽업 10% 할인"),
    dict(name="OO안경 강남점", distance="8.4km", benefit=""),
]

# (brand, name, cycle, price, rating, reviews, hex, family, water, material, dia, gdia, dk, new, best)
PRODUCTS = [
    ("브랜드 A", "OO 브라운", "한달", 12900, 4.8, 3201, "#8A5B3A", "브라운", 45, "하이드로겔", 14.0, 13.4, 28, False, 1),
    ("브랜드 A", "모카 브라운", "한달", 13900, 4.8, 2104, "#7B4E33", "브라운", 58, "실리콘 하이드로겔", 14.2, 13.2, 86, False, None),
    ("브랜드 B", "◇◇ 초코 원데이", "원데이", 11900, 4.9, 2877, "#4F3020", "브라운", 55, "하이드로겔", 14.0, 13.0, 30, False, 2),
    ("브랜드 B", "허니 헤이즐", "한달", 11900, 4.7, 1203, "#B07A3F", "브라운", 55, "실리콘 하이드로겔", 14.0, 13.0, 80, False, None),
    ("브랜드 C", "소프트 초코", "원데이", 12500, 4.9, 1890, "#5E3B26", "브라운", 50, "하이드로겔", 14.0, 13.0, 32, False, None),
    ("브랜드 C", "△△ 그레이 원데이", "원데이", 13900, 4.6, 1920, "#8C8F99", "그레이", 38, "하이드로겔", 14.2, 13.6, 24, False, 3),
    ("브랜드 D", "□□ 블랙 한달", "한달", 10900, 4.6, 980, "#2A2A30", "블랙", 45, "하이드로겔", 14.0, 13.2, 26, False, None),
    ("브랜드 D", "로즈 핑크", "2주", 13500, 4.4, 512, "#C98A92", "핑크", 42, "하이드로겔", 14.0, 13.4, 25, False, None),
    ("브랜드 E", "샤인 블루", "한달", 14900, 4.5, 640, "#4F6EC2", "블루", 40, "하이드로겔", 14.2, 13.6, 24, True, None),
    ("브랜드 G", "뉴 라떼", "2주", 12900, 4.8, 1203, "#A98466", "브라운", 48, "하이드로겔", 14.0, 13.2, 28, True, None),
    ("브랜드 J", "미스티 그레이", "한달", 12900, 4.5, 733, "#9AA0A8", "그레이", 46, "하이드로겔", 14.0, 13.4, 27, False, None),
    ("브랜드 H", "△△ 헤이즐 원데이", "원데이", 9900, 4.5, 845, "#9C6B3C", "브라운", 52, "하이드로겔", 14.0, 13.0, 30, False, None),
]

REVIEW_SUMMARY = {"착용감이 편해요": 82, "발색이 자연스러워요": 76, "건조함이 느껴져요": 12}


def reset_and_seed():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with Session(engine) as db:
        seed(db)


# 예전 버전으로 만든 DB도 지우지 않고 그대로 쓸 수 있게 새 칸을 자동으로 추가
UPGRADES = [
    f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {col} VARCHAR({size})"
    for table in ("reservations", "lenses")
    for col, size in (("cyl_left", 8), ("cyl_right", 8), ("axis_left", 4), ("axis_right", 4))
]


def ensure_seeded():
    Base.metadata.create_all(bind=engine)
    with engine.begin() as conn:
        for sql in UPGRADES:
            conn.execute(text(sql))
    with Session(engine) as db:
        if db.query(Store).count() == 0:
            seed(db)
        if db.query(EyeInfo).count() == 0:
            db.add(EyeInfo())
            db.commit()


def seed(db: Session):
    stores = [Store(**s) for s in STORES]
    db.add_all(stores)
    db.add(EyeInfo())  # 내 눈 정보: L -3.25 / R -3.00, 난시 없음
    products = {}
    for p in PRODUCTS:
        prod = Product(
            brand=p[0], name=p[1], cycle=p[2], price=p[3], rating=p[4], review_count=p[5],
            color_hex=p[6], color_family=p[7], water_content=p[8], material=p[9],
            diameter=p[10], graphic_diameter=p[11], dk=p[12], is_new=p[13], best_rank=p[14],
            review_summary=REVIEW_SUMMARY,
        )
        db.add(prod)
        products[p[1]] = prod
    db.flush()

    today = now().date()
    shinchon = stores[0]

    # 보관함: 사용 중 1 / 미개봉 1 / 사용 완료 4
    in_use = Lens(
        product_id=products["OO 브라운"].id, store_id=shinchon.id, status="사용 중",
        sph_left="-3.25", sph_right="-3.00", quantity=1,
        pickup_date=today - timedelta(days=6), opened_at=today - timedelta(days=5),
        replace_at=today - timedelta(days=5) + timedelta(days=CYCLE_DAYS["한달"]),
    )
    unopened = Lens(
        product_id=products["△△ 헤이즐 원데이"].id, store_id=shinchon.id, status="미개봉",
        sph_left="-3.25", sph_right="-3.25", quantity=10, pickup_date=today - timedelta(days=20),
    )
    db.add_all([in_use, unopened])

    done_logs = [
        # name, rating, comfort, hours, issues, color, repurchase, memo, period, wear_count, avg, discomfort, days_ago
        ("OO 브라운", 3, "보통이에요", "6~8시간", ["건조함", "뻑뻑함"], "만족", False,
         "색은 예쁜데 오후엔 건조했어요", "한달용 · 30일 사용", 18, 7.4, 5, 2),
        ("◇◇ 초코 원데이", 5, "편했어요", "8시간 이상", [], "만족", True,
         "하루 종일 껴도 건조하지 않고 색도 자연스러웠어요", "원데이 · 8회 착용", 8, 8.5, 0, 12),
        ("△△ 그레이 원데이", 2, "불편했어요", "4시간 미만", ["이물감", "충혈"], "만족", False,
         "색은 예쁜데 2시간 지나면 이물감이 심했어요", "원데이 · 10회 착용", 10, 3.8, 6, 50),
        ("□□ 블랙 한달", 4, "편했어요", "6~8시간", ["건조함"], "보통", True,
         "무난하게 잘 썼어요", "한달용 · 30일 사용", 22, 7.0, 2, 80),
    ]
    for name, rating, comfort, hours, issues, color, rep, memo, period, cnt, avg, disc, ago in done_logs:
        prod = products[name]
        lens = Lens(
            product_id=prod.id, store_id=shinchon.id, status="사용 완료",
            sph_left="-3.25", sph_right="-3.00", quantity=1,
            pickup_date=today - timedelta(days=ago + 31), opened_at=today - timedelta(days=ago + 30),
            replace_at=today - timedelta(days=ago),
        )
        db.add(lens)
        db.flush()
        db.add(LensLog(
            lens_id=lens.id, product_id=prod.id, period=period, rating=rating, comfort=comfort,
            comfy_hours=hours, issues=issues, color_satisfaction=color, repurchase=rep, memo=memo,
            wear_count=cnt, avg_hours=avg, discomfort_count=disc,
            created_at=datetime.combine(today - timedelta(days=ago), time(21, 0), tzinfo=KST),
        ))
    db.flush()

    # 지난 6일 착용 기록 (착용 캘린더 / 주간 리포트용)
    pattern = [  # (days_ago, start, hours, feeling, symptoms)
        (6, (9, 0), 7.5, "편안", []),
        (5, (8, 30), 9.7, "아픔", ["충혈", "이물감"]),
        (4, (9, 10), 9.2, "불편", ["건조함"]),
        (3, (10, 0), 6.5, "괜찮음", []),
        (2, (9, 0), 8.0, "편안", []),
        (1, (8, 40), 7.8, "보통", ["뻑뻑함"]),
    ]
    for ago, (h, m), hours, feeling, symptoms in pattern:
        start = datetime.combine(today - timedelta(days=ago), time(h, m), tzinfo=KST)
        s = WearSession(lens_id=in_use.id, started_at=start, ended_at=start + timedelta(hours=hours))
        db.add(s)
        db.flush()
        db.add(EyeCheck(session_id=s.id, feeling=feeling, symptoms=symptoms,
                        created_at=s.ended_at + timedelta(minutes=5)))

    # 예약 내역 1건 (마이윙크)
    db.add(Reservation(
        product_id=products["모카 브라운"].id, store_id=shinchon.id, sph_left="-3.25", sph_right="-3.00",
        quantity=1, pickup_date=today + timedelta(days=1), status="픽업 가능",
    ))
    db.commit()


__all__ = ["reset_and_seed", "ensure_seeded", "USER_NAME", "UTEvent"]
