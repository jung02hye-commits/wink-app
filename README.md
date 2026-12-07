# WINC · 윙크 리디자인 앱 (UT용)

Figma `인터디_3조 와이어프레임 (UT 테스크)`의 **High-fi Prototype**을 실제로 동작하는 웹앱으로 옮긴 프로젝트예요.
팀원 각자 Docker로 띄워서 사용성 테스트(UT)를 진행할 수 있어요.

| 구분 | 기술 |
| --- | --- |
| Frontend | Next.js 14 (React 18, App Router) |
| Backend | FastAPI (Python 3.12) · SQLAlchemy |
| DB | PostgreSQL 16 |
| 실행 | Docker Compose |

---

## 1. 처음 한 번만 준비

1. **Docker Desktop** 설치 → <https://www.docker.com/products/docker-desktop/> (설치 후 실행해 두기)
2. **Git** 설치 (맥은 터미널에서 `git --version` 치면 설치 안내가 떠요)
3. 코드 받기

```bash
git clone https://github.com/jung02hye-commits/wink-app.git
cd wink-app
```

## 2. 실행

```bash
docker compose up --build
```

- 처음엔 이미지를 받느라 3~5분 걸려요. `frontend-1 | ✓ Ready` 가 보이면 준비 끝.
- 브라우저에서 **<http://localhost:3100>** 열기 → 온보딩(눈 깜빡임) 후 홈으로 이동해요.
- 크롬 개발자도구(⌥⌘I) → 휴대폰 아이콘을 누르면 모바일 화면으로 볼 수 있어요.
- API 문서: <http://localhost:8100/docs>

종료는 터미널에서 `Ctrl + C`, 완전히 내리려면 `docker compose down`.

### 휴대폰으로 테스트하기
노트북과 휴대폰이 **같은 와이파이**에 있으면 휴대폰 브라우저에서 `http://<노트북 IP>:3100` 으로 접속돼요.
- 맥: 시스템 설정 › Wi-Fi › 세부사항에서 IP 확인 (예: `192.168.0.12`)
- 윈도우: `ipconfig` → IPv4 주소

---

## 3. UT 진행 방법

### 참여자 바꿀 때마다
1. 하단 탭 **마이윙크 › 🧪 UT 도구**에서 참여자 이름 입력 후 **저장** (예: `P1 김OO`)
2. **데이터 초기화** → 모든 기록이 처음 상태(정유나 님 시나리오)로 돌아가요
3. 주소창에 `localhost:3100` 다시 입력해서 온보딩부터 시작

### 테스크 (Figma 기준)

| 테스크 | 참여자 행동 | 지나가는 화면 |
| --- | --- | --- |
| TASK 1 · 렌즈 등록 | 렌즈 고르고 픽업 예약 → 받은 렌즈 개봉 기록 → 교체일 확인 | 홈 › 상품 상세 › 픽업 예약(도수 선택) › 예약 완료 › 기록·보관함 › 렌즈 정보(개봉하기) › 착용 연결 › 교체일 확인 › 홈 |
| TASK 2 · 착용 체크 | 착용 시작 → 계속 껴도 되는지 확인 → 착용 종료 후 눈 상태 기록 → 사진으로 눈 확인하고 안약 고르기 | 홈 › 착용 시작 › 착용 타이머 › 착용 종료 › 눈 상태 기록 › 사진으로 눈 체크(촬영) › AI 눈 상태 분석 › 증상 맞춤 안약 › 안약 상세 · 근처 약국 |
| TASK 3 · 렌즈 기록 · 재구매 | 다 쓴 렌즈 기록 남기기 → 가장 별로였던 렌즈와 이유 찾기 → 기록 기반으로 다음 렌즈 예약 | 홈 › 렌즈 기록 쓰기 › 기록·렌즈 기록(별점 낮은순/높은순) › 렌즈 기록 상세 › 기록 기반 추천 › 상품 상세 › 픽업 예약 |

### 기록 내려받기
마이윙크 › UT 도구 › **기록 CSV 받기** → 참여자별 화면 이동 · 버튼 클릭 시간이 엑셀로 열려요.
(로그 저장 시 작성에 걸린 시간(초)도 함께 남아요.)

---

## UT 1차 반영 (12월)

1. **도수 기본값 + 난시**: 예약할 때 '내 눈 정보'에 저장된 도수가 자동으로 채워지고, 바뀌었을 때만 수정. 난시(원주 · 축) 선택 추가. 마이윙크 › 내 눈 정보에서 수정 가능
2. **홈으로 쉽게 이동**: 하단 탭이 없는 화면에도 헤더 오른쪽에 홈 버튼
3. **방금 받은 렌즈 바로 개봉**: 홈 '픽업 완료' 카드, 예약 완료 화면 '렌즈 받았어요 · 바로 개봉하기', 보관함 맨 위에 NEW 표시
4. **용어**: '로그' → '렌즈 기록'
5. **눈 사진 촬영 가이드**: 얼굴 윤곽 + 두 눈 위치 표시
6. **눈 상태 기록 순서**: 메모까지 먼저 저장 → 저장 후 사진 체크 제안

> 이전 버전으로 만든 DB도 자동으로 새 칸이 추가돼서, 업데이트할 때 데이터를 지울 필요가 없어요.

---

## 4. 폴더 구조

```
wink-app/
├─ docker-compose.yml        # db + backend + frontend
├─ backend/                  # FastAPI
│  └─ app/
│     ├─ main.py             # 앱 시작, 라우터 연결
│     ├─ models.py           # DB 테이블 (상품, 매장, 예약, 보관함 렌즈, 착용, 눈 상태, 렌즈 로그, UT 기록)
│     ├─ seed.py             # UT 시나리오 초기 데이터
│     └─ routers/            # catalog(스토어·예약) / record(기록 탭) / misc(홈·마이·UT)
└─ frontend/                 # Next.js
   ├─ app/                   # 화면 (home, store, products, record, lenses, wear, eye-check, logs, recommend, my)
   ├─ components/            # 탭바, 바텀시트, 픽업 예약 시트(도수 선택) 등
   └─ lib/                   # API 호출, UT 기록, 포맷
```

## 5. 자주 생기는 문제

- **포트가 이미 사용 중** (`port is already allocated`): `.env.example`을 `.env`로 복사해서 `FRONTEND_PORT=3200` 처럼 바꾸고 다시 실행
- **DB를 완전히 새로 만들고 싶을 때**: `docker compose down -v` 후 `docker compose up --build`
- **코드 수정이 반영 안 될 때**: `docker compose up --build` (빌드 다시)
- **화면이 계속 "불러오는 중…"**: 백엔드가 아직 뜨는 중일 수 있어요. 터미널에 `backend-1 | Application startup complete` 가 보일 때까지 기다리기

## 6. 도커 없이 개발하기 (선택)

```bash
# DB만 도커로
docker compose up db -d   # (db 포트를 쓰려면 docker-compose.yml 의 db 에 ports: ["5432:5432"] 추가)

# 백엔드
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# 프론트엔드 (다른 터미널)
cd frontend && npm install && npm run dev
```

## 참고
- 상품 · 배너 · 안약 사진은 팀 Figma의 AI 이미지 에셋을 사용했어요. 렌즈 사진은 상품마다 렌즈 색만 바꿔서 만들었어요 (`frontend/public/images`).
- 사진으로 눈 체크는 **UT용 가짜 분석**이에요. 폰에서는 실제 카메라가 열리지만, 결과는 사진이 아니라 참여자가 고른 증상과 오늘 착용 시간으로 만들어져요. 사진은 서버에 올라가지 않아요. 카메라가 불편하면 '샘플 사진으로 체크'를 눌러도 돼요.
- 콘택트렌즈는 온라인 판매가 금지되어, 앱은 **예약만** 하고 결제는 매장에서 하는 흐름이에요.
