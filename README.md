# 스터디카페 좌석 관리 시스템

Node.js(Express) + React + MySQL 로 만든 스터디카페 웹사이트입니다.
회원은 시간권을 구매하고 좌석에 입실·퇴실·이동하며, 관리자는 좌석·상품·회원·이용 내역을 관리합니다.
로그인 화면에서 **회원 로그인 / 관리자 로그인** 탭으로 구분합니다.

---

## 1. 실행 방법

### ① 데이터베이스 준비
`schema.sql` 을 이미 실행했다면 넘어가세요. (아직이라면 MySQL Workbench 에서 실행)
예전 스키마(`seat_usages.active_seat_id` 컬럼이 있는 버전)로 만든 DB 라면 `schema.sql` 맨 위 주석의 `ALTER TABLE` 문을 한 번 실행하세요.

### ② 백엔드 (API 서버, 포트 4000)
```powershell
cd backend
npm install
```
`backend/.env` 파일을 열어 **DB_PASSWORD** 에 MySQL root 비밀번호를 적습니다. (`.env.example` 참고)

샘플 계정의 비밀번호는 `'hashed_admin_pw'` 같은 임시 문자열이라 그대로는 로그인할 수 없습니다.
아래 명령을 **한 번** 실행하면 실제 bcrypt 해시로 바뀝니다.
```powershell
npm run init-passwords
```
서버 실행 (코드를 고치면 자동 재시작):
```powershell
npm run dev
```
터미널에 `MySQL 연결 성공` 이 보이면 정상입니다.

### ③ 프론트엔드 (React 화면, 포트 5173) — 새 터미널에서
```powershell
cd frontend
npm install
npm run dev
```
브라우저에서 http://localhost:5173 접속.

### 샘플 계정 (`npm run init-passwords` 실행 후)
| 구분 | 아이디 | 비밀번호 |
|---|---|---|
| 관리자 | admin | 1234 |
| 회원 | user1 (김민수) | user1234 |
| 회원 | user2 (이지은) | user1234 |

회원은 회원가입 화면에서 새로 만들 수도 있습니다. 관리자는 화면에서 가입할 수 없고, 아래 명령으로 추가합니다.

### 관리자 계정 추가
```powershell
cd backend
npm run create-admin -- 아이디 비밀번호
```
비밀번호를 bcrypt 해시로 바꿔 `admins` 테이블에 넣습니다. (같은 아이디가 있으면 추가하지 않음)
SQL 로 직접 `INSERT` 하면 비밀번호가 해시되지 않아 로그인할 수 없으니 이 명령을 사용하세요.

---

## 2. 전체 구조 한눈에 보기

```
브라우저 (React, :5173)                          서버 (Express, :4000)                     MySQL
┌──────────────────────────┐   fetch('/api/…')  ┌───────────────────────────────┐   SQL   ┌──────────┐
│ pages/  화면              │ ─────────────────▶ │ routes/      주소 → 함수 연결  │ ──────▶ │ study_   │
│   ↓ 버튼 클릭              │  (Vite proxy 가     │   ↓                            │         │  cafe    │
│ api/    API 호출 함수      │   4000번으로 전달)   │ middlewares/ 로그인·권한 검사   │         │          │
│   ↓                       │                    │   ↓                            │         │ users    │
│ api/client.js 공통 fetch   │ ◀───────────────── │ controllers/ 요청 검사·응답     │ ◀────── │ admins   │
│   (토큰 자동 첨부)          │       JSON 응답     │   ↓                            │         │ seats    │
└──────────────────────────┘                    │ services/    트랜잭션 업무 로직  │         │ products │
                                                │   ↓                            │         │ user_    │
                                                │ models/      SQL 실행          │         │  passes  │
                                                └───────────────────────────────┘         │ seat_    │
                                                                                          │  usages  │
                                                                                          └──────────┘
```

**예시: 회원이 "입실하기" 버튼을 누르면**
1. `frontend/src/pages/user/SeatsPage.jsx` → `handleCheckIn()`
2. `frontend/src/api/userApi.js` → `checkIn(seatId, userPassId)` → `POST /api/usages/check-in`
3. `backend/src/routes/usageRoutes.js` → `requireAuth`, `requireRole('user')` 통과
4. `backend/src/controllers/usageController.js` → `checkIn()` 에서 값 검사
5. `backend/src/services/seatUsageService.js` → `checkIn()` 트랜잭션 시작
6. `backend/src/models/*.js` → 회원 잠금, 시간권 확인, 좌석 상태 확인, `INSERT INTO seat_usages`
7. 성공하면 COMMIT → JSON 응답 → 화면에 "A-02 좌석에 입실했습니다." 표시

---

## 3. 폴더 구조

파일별 함수와 설정값(실행 명령, 환경변수, 포트 등)은 [파일구조.md](파일구조.md)에 자세히 정리했습니다.

```
study_cafe/
├── schema.sql                      테이블 생성 + 인덱스 + 샘플 데이터
├── ERD.png                         ERD 그림
├── 파일구조.md                      파일·폴더별 역할과 설정
│
├── backend/                        Node.js + Express API 서버
│   ├── .env.example                환경변수 예시 (복사해서 .env 로 사용)
│   ├── package.json
│   ├── scripts/
│   │   ├── initSamplePasswords.js  샘플 계정 비밀번호를 bcrypt 해시로 바꾸는 스크립트
│   │   └── createAdmin.js          관리자 계정 추가 스크립트 (npm run create-admin)
│   └── src/
│       ├── server.js               ★ 시작점: DB 확인 후 서버 실행
│       ├── app.js                  Express 앱 조립 (미들웨어 → 라우터 → 에러 처리)
│       ├── config/
│       │   ├── index.js            .env 읽어서 설정 객체로
│       │   └── db.js               MySQL 연결 풀 + withTransaction()
│       ├── routes/                 "어떤 주소 → 어떤 컨트롤러 함수" 연결표
│       │   ├── index.js            모든 라우터를 /api 아래에 모음 (API 지도)
│       │   ├── authRoutes.js       /api/auth      회원가입·로그인
│       │   ├── seatRoutes.js       /api/seats     좌석 배치도
│       │   ├── productRoutes.js    /api/products  상품 목록
│       │   ├── passRoutes.js       /api/passes    내 시간권·구매
│       │   ├── usageRoutes.js      /api/usages    입실·퇴실·이동·내역
│       │   └── adminRoutes.js      /api/admin     관리자 전용 전부
│       ├── middlewares/
│       │   ├── auth.js             requireAuth(로그인 검사), requireRole(회원/관리자 검사)
│       │   ├── errorHandler.js     모든 에러 → { message } JSON
│       │   └── requestLogger.js    요청을 터미널에 출력
│       ├── controllers/            요청 값 꺼내기 → 검사 → 모델/서비스 호출 → 응답
│       │   ├── authController.js
│       │   ├── seatController.js
│       │   ├── productController.js
│       │   ├── passController.js
│       │   ├── usageController.js
│       │   ├── userController.js
│       │   └── dashboardController.js
│       ├── services/
│       │   └── seatUsageService.js 입실·퇴실·이동·강제퇴실 (여러 테이블을 트랜잭션으로 함께 변경)
│       ├── models/                 테이블별 SQL 모음 (DB 에 직접 닿는 유일한 곳)
│       │   ├── userModel.js        users
│       │   ├── adminModel.js       admins
│       │   ├── seatModel.js        seats
│       │   ├── productModel.js     products
│       │   ├── userPassModel.js    user_passes
│       │   ├── seatUsageModel.js   seat_usages
│       │   └── dashboardModel.js   통계 (여러 테이블 집계)
│       └── utils/
│           ├── HttpError.js        상태코드 + 메시지를 담는 에러
│           ├── token.js            JWT 발급·검증
│           └── validate.js         입력값 검사 도우미
│
└── frontend/                       React (Vite) 화면
    ├── index.html                  HTML 한 장 (React 가 #root 에 그림)
    ├── vite.config.js              개발 서버 + /api → 4000번 proxy
    ├── package.json
    └── src/
        ├── main.jsx                ★ 시작점: Router + AuthProvider + App
        ├── App.jsx                 주소 → 페이지 연결표 (라우트)
        ├── api/                    백엔드 호출 함수
        │   ├── client.js           공통 fetch (토큰 첨부, 에러 처리)
        │   ├── authApi.js
        │   ├── userApi.js
        │   └── adminApi.js
        ├── context/
        │   └── AuthContext.jsx     로그인 상태 공유 (useAuth)
        ├── components/             여러 페이지가 함께 쓰는 부품
        │   ├── ProtectedRoute.jsx  로그인·역할 검사 후 화면 보여주기
        │   ├── AppHeader.jsx       상단 메뉴
        │   ├── SeatMap.jsx         좌석 배치도 (pos_x, pos_y 로 배치)
        │   └── Notice.jsx          성공/실패 알림
        ├── layouts/
        │   ├── UserLayout.jsx      회원 화면 틀 (헤더 + Outlet)
        │   └── AdminLayout.jsx     관리자 화면 틀 (어두운 헤더 + Outlet)
        ├── pages/
        │   ├── LoginPage.jsx       로그인 (회원/관리자 탭)
        │   ├── SignupPage.jsx      회원가입
        │   ├── user/
        │   │   ├── SeatsPage.jsx   좌석 선택·입실·퇴실·이동
        │   │   ├── PassesPage.jsx  시간권 구매·내 시간권
        │   │   └── HistoryPage.jsx 내 이용 내역
        │   └── admin/
        │       ├── DashboardPage.jsx     실시간 현황·통계·강제 퇴실
        │       ├── SeatManagePage.jsx    좌석 추가·수정·삭제
        │       ├── ProductManagePage.jsx 시간권 상품 관리
        │       ├── UserManagePage.jsx    회원 목록·시간권·삭제
        │       └── UsageHistoryPage.jsx  전체 이용 내역
        ├── utils/
        │   ├── authStorage.js      토큰을 localStorage 에 저장
        │   └── format.js           시간·금액·날짜 표시, 좌석 상태 계산
        └── styles/
            └── global.css          전체 디자인
```

> `package.json` 은 JSON 형식이라 주석을 쓸 수 없어서, npm 이 허용하는 `"//"` 키에 설명을 적어 두었습니다.

---

## 4. 화면 목록

| 주소 | 누가 | 하는 일 |
|---|---|---|
| `/login` | 모두 | 회원/관리자 탭을 골라 로그인 |
| `/signup` | 모두 | 회원가입 |
| `/user` | 회원 | 좌석 배치도에서 빈 좌석 선택 → 시간권 골라 입실 / 이용 중이면 다른 좌석으로 이동 / 퇴실 |
| `/user/passes` | 회원 | 시간권 구매, 내 시간권 남은 시간 |
| `/user/history` | 회원 | 내 입실·퇴실 기록 |
| `/admin` | 관리자 | 이용 현황 숫자, 실시간 좌석 배치도, 시간 초과 좌석 표시, 강제 퇴실 |
| `/admin/seats` | 관리자 | 좌석 추가·수정(번호, 위치, 상태)·삭제 |
| `/admin/products` | 관리자 | 시간권 상품 추가·수정·삭제 |
| `/admin/users` | 관리자 | 회원 목록, 회원별 시간권, 회원 삭제 |
| `/admin/usages` | 관리자 | 전체 이용 내역 (상태 필터, 검색) |

회원이 `/admin` 으로 가거나 관리자가 `/user` 로 가면 자기 화면으로 돌려보냅니다. (`ProtectedRoute`)
API 도 `requireRole` 미들웨어가 한 번 더 막기 때문에 주소를 직접 호출해도 권한 없는 기능은 쓸 수 없습니다.

---

## 5. 테이블·컬럼이 쓰이는 곳

| 테이블 | 컬럼 | 사용 위치 |
|---|---|---|
| **users** | user_id | 토큰의 id, 시간권 소유자, 관리자 회원 목록 |
| | login_id | 회원 로그인, 회원가입 중복 검사, 관리자 화면 표시 |
| | password_hash | 회원가입 시 bcrypt 해시 저장, 로그인 시 비교 |
| | name | 헤더 "OOO님", 관리자 현황/회원/이용 내역 |
| **admins** | admin_id | 관리자 토큰의 id, `/api/auth/me` |
| | login_id | 관리자 로그인, 헤더 표시 |
| | password_hash | 관리자 로그인 비밀번호 비교 |
| **seats** | seat_id | 입실·이동 대상, 관리자 수정·삭제 |
| | seat_number | 배치도 좌석 이름, 중복 불가 |
| | pos_x, pos_y | 배치도에서 좌석이 놓일 가로·세로 칸 (`SeatMap.jsx`) |
| | condition_status | NORMAL 만 입실 가능, MAINTENANCE 는 줄무늬, DISABLED 는 점선 |
| **products** | product_id | 시간권 구매, 관리자 수정·삭제 |
| | name | 상품 이름 표시 |
| | provide_minutes | 구매 시 remaining_minutes 로 복사 |
| | price | 상품 가격, 시간당 가격, 대시보드 매출 합계 |
| **user_passes** | user_pass_id | 입실 시 사용할 시간권 선택 |
| | user_id | 내 시간권 조회, 남의 시간권 사용 방지 |
| | product_id | 상품 이름·제공 시간 JOIN |
| | remaining_minutes | 남은 시간 표시, 0 이면 입실 불가, 퇴실 시 차감 |
| | created_at | 구매 일시, 오늘 매출 계산 |
| **seat_usages** | usage_id | 이용 기록 번호 |
| | seat_id | 어느 좌석에 앉았는지 |
| | user_pass_id | 어느 시간권으로 앉았는지 (→ 어느 회원인지) |
| | check_in_at | 입실 시각, 이용 시간 계산 |
| | check_out_at | NULL = 이용 중(배치도 JOIN, 이용 내역 상태), 퇴실 시 현재 시각 기록 |
| | deducted_minutes | 퇴실 시 차감한 시간 기록 |

### 인덱스·제약조건이 쓰이는 곳

| 설계 | 코드에서 |
|---|---|
| `idx_seat_usages_active (seat_id, check_out_at)` | 좌석 배치도 JOIN, 좌석의 현재 이용자 찾기 (`seat_id = ? AND check_out_at IS NULL`) |
| `idx_user_passes_active (user_id, remaining_minutes)` | 입실할 때 고를 수 있는 시간권 (`user_id = ? AND remaining_minutes > 0`, `GET /passes/me/usable`) |
| `uq_seat_usages_one_active_per_seat` (UNIQUE 함수 인덱스) | 같은 좌석 동시 입실 차단 → `ER_DUP_ENTRY` 를 "이미 사용 중인 좌석" 409 로 변환 |
| UNIQUE `users.login_id` / `admins.login_id` / `seats.seat_number` | 회원가입·관리자 추가·좌석 추가 시 중복 안내 |
| CHECK `condition_status`, `provide_minutes > 0`, `price >= 0` | 입력값 검사(`validate.js`)와 화면 입력칸 범위가 같은 규칙 |
| CHECK `remaining_minutes >= 0`, `deducted_minutes >= 0` | 차감 시간 = min(이용 시간, 남은 시간) 으로 음수가 되지 않게 계산 |
| FK `ON DELETE RESTRICT` (좌석·상품) | 이용 기록 있는 좌석, 판매된 상품 삭제 시 안내 메시지 |
| FK `ON DELETE CASCADE` (회원 → 시간권 → 이용 기록) | 회원 삭제 시 함께 삭제됨을 확인 창에서 안내 |
| DEFAULT `CURRENT_TIMESTAMP` (check_in_at, created_at), `0` (deducted_minutes) | 입실·구매 INSERT 에서 이 컬럼들을 생략해 DB 기본값 사용 |
| DEFAULT `'NORMAL'` (condition_status), `0` (pos_x, pos_y) | 좌석 추가 시 상태를 안 보내면 'NORMAL', 위치는 0 이상 허용 (`seatController.js`) |

### 정규화 (3NF)
모든 테이블은 단일 컬럼 기본키(대리키)라 부분 종속이 없고(2NF), 키가 아닌 컬럼이 다른 키가 아닌 컬럼을 결정하는 이행적 종속도 없습니다(3NF).
예전 `seat_usages.active_seat_id` 는 `seat_id`·`check_out_at` 으로 계산되는 파생 컬럼(이행적 종속)이라 없애고,
같은 규칙을 테이블 컬럼이 아닌 **UNIQUE 함수 인덱스**로 지키도록 바꿨습니다.

---

## 6. 동작 규칙

- **시간 차감**: 퇴실할 때 `입실~퇴실 시간(1분 미만은 1분으로 올림)` 만큼 `remaining_minutes` 에서 뺍니다.
  남은 시간보다 오래 있었으면 남은 시간까지만 뺍니다. (음수 방지)
- **이용 중 남은 시간**: 화면에는 `remaining_minutes - 지금까지 이용한 시간` 을 보여주고, 30초마다 새로고침합니다.
  0 이하가 되면 "시간 초과"로 표시되고 관리자 현황에서 빨간 테두리가 생깁니다. (자동 퇴실은 하지 않고 관리자가 퇴실 처리)
- **좌석 이동**: 지금 좌석을 퇴실 처리(시간 차감)하고 같은 시간권으로 새 좌석에 입실합니다. 기록이 2줄 생깁니다.
- **중복 입실 방지**
  - 같은 좌석에 두 명: UNIQUE 함수 인덱스 `uq_seat_usages_one_active_per_seat` 가 DB 에서 막습니다. (동시에 눌러도 한 명만 성공)
  - 한 회원이 두 좌석: 서비스에서 이용 중인지 검사하고, 회원 행을 `FOR UPDATE` 로 잠가 동시 요청을 줄 세웁니다.
- **트랜잭션**: 퇴실·이동은 `seat_usages` 와 `user_passes` 를 함께 바꾸므로 `withTransaction` 으로 묶어, 중간에 실패하면 전부 취소됩니다.
- **삭제 제한 (FK)**
  - 이용 기록이 있는 좌석은 삭제 불가 (`ON DELETE RESTRICT`) → 상태를 '사용 불가'로 바꾸세요.
  - 판매된 상품은 삭제 불가 (`ON DELETE RESTRICT`).
  - 회원 삭제 시 그 회원의 시간권·이용 기록도 함께 삭제 (`ON DELETE CASCADE`).
- **결제**: 실제 결제 연동은 없습니다. "구매하기"를 누르면 바로 시간권이 발급됩니다.
- **매출**: 스키마에 결제 금액 컬럼이 없어서 `판매된 시간권 × 현재 상품 가격` 으로 계산합니다.

---

## 7. API 목록

모든 주소 앞에 `/api` 가 붙습니다. 🔒 = 로그인 필요 (헤더 `Authorization: Bearer <토큰>`)

| 메서드 | 주소 | 권한 | 설명 |
|---|---|---|---|
| GET | /health | - | 서버 상태 |
| POST | /auth/signup | - | 회원가입 `{ login_id, password, name }` |
| POST | /auth/login/user | - | 회원 로그인 `{ login_id, password }` |
| POST | /auth/login/admin | - | 관리자 로그인 `{ login_id, password }` |
| GET | /auth/me | 🔒 | 내 정보 |
| GET | /seats | 🔒 | 좌석 배치도 |
| GET | /products | 🔒 | 상품 목록 |
| GET | /passes/me | 🔒회원 | 내 시간권 (전체) |
| GET | /passes/me/usable | 🔒회원 | 남은 시간이 있는 내 시간권 |
| POST | /passes | 🔒회원 | 시간권 구매 `{ product_id }` |
| GET | /usages/me/current | 🔒회원 | 지금 이용 중인 좌석 |
| GET | /usages/me | 🔒회원 | 내 이용 내역 |
| POST | /usages/check-in | 🔒회원 | 입실 `{ seat_id, user_pass_id }` |
| POST | /usages/check-out | 🔒회원 | 퇴실 |
| POST | /usages/move | 🔒회원 | 좌석 이동 `{ seat_id }` |
| GET | /admin/dashboard | 🔒관리자 | 통계 |
| GET / POST | /admin/seats | 🔒관리자 | 좌석 배치도(이용자 포함) / 좌석 추가 |
| PUT / DELETE | /admin/seats/:seatId | 🔒관리자 | 좌석 수정 / 삭제 |
| POST | /admin/seats/:seatId/check-out | 🔒관리자 | 강제 퇴실 |
| GET / POST | /admin/products | 🔒관리자 | 상품 목록 / 추가 |
| PUT / DELETE | /admin/products/:productId | 🔒관리자 | 상품 수정 / 삭제 |
| GET | /admin/users | 🔒관리자 | 회원 목록 |
| GET | /admin/users/:userId/passes | 🔒관리자 | 회원의 시간권 |
| DELETE | /admin/users/:userId | 🔒관리자 | 회원 삭제 |
| GET | /admin/usages | 🔒관리자 | 전체 이용 내역 |

---

## 8. 사용 기술

| 구분 | 기술 | 용도 |
|---|---|---|
| 백엔드 | Express 5 | 웹 서버, 라우팅 (async 에러 자동 전달) |
| | mysql2 | MySQL 접속 (Promise 방식) |
| | bcryptjs | 비밀번호 해시 |
| | jsonwebtoken | 로그인 토큰(JWT) |
| | dotenv | .env 환경변수 읽기 |
| 프론트엔드 | React 19 | 화면 |
| | React Router 7 | 주소별 페이지 전환 |
| | Vite 8 | 개발 서버, 빌드, API proxy |
