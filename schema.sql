-- =====================================================================
-- 파일: schema.sql
-- 역할: 스터디카페 데이터베이스(study_cafe)의 테이블 생성 + 샘플 데이터 입력 스크립트
--       (사용자가 직접 작성한 스키마를 프로젝트에 함께 보관한 것입니다.)
-- 실행: MySQL Workbench 또는 `mysql -u root -p < schema.sql`  (처음 DB 를 만들 때 1번만)
-- 주의: 샘플 계정의 password_hash 는 진짜 해시가 아니라서 그대로는 로그인되지 않습니다.
--       backend 폴더에서 `npm run init-passwords` 를 실행하면 실제 bcrypt 해시로 바뀝니다.
-- 변경: 3NF 를 지키기 위해 seat_usages.active_seat_id(파생 컬럼)를 없애고 함수 인덱스로 바꿨습니다.
--       예전 스키마(active_seat_id 있음)로 만든 DB 는 아래 문장을 한 번 실행하면 됩니다.
--         ALTER TABLE seat_usages
--             DROP COLUMN active_seat_id,
--             ADD UNIQUE INDEX uq_seat_usages_one_active_per_seat
--                 ((CASE WHEN check_out_at IS NULL THEN seat_id END));
-- =====================================================================

CREATE DATABASE study_cafe;
USE study_cafe;

-- 1. 일반 회원 테이블
CREATE TABLE users (
    user_id       INT AUTO_INCREMENT PRIMARY KEY,
    login_id      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name          VARCHAR(50)  NOT NULL
);

-- 2. 관리자 계정 테이블
CREATE TABLE admins (
    admin_id      INT AUTO_INCREMENT PRIMARY KEY,
    login_id      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

-- 3. 개별 좌석 테이블
CREATE TABLE seats (
    seat_id          INT AUTO_INCREMENT PRIMARY KEY,
    seat_number      VARCHAR(20) NOT NULL UNIQUE,
    pos_x            INT         NOT NULL DEFAULT 0,
    pos_y            INT         NOT NULL DEFAULT 0,
    condition_status VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    CONSTRAINT chk_seat_condition
        CHECK (condition_status IN ('NORMAL', 'MAINTENANCE', 'DISABLED'))
);

-- 4. 시간권 상품 마스터 테이블
CREATE TABLE products (
    product_id      INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    provide_minutes INT          NOT NULL,
    price           INT          NOT NULL,
    CONSTRAINT chk_provide_minutes CHECK (provide_minutes > 0),
    CONSTRAINT chk_product_price   CHECK (price >= 0)
);

-- 5. 회원 보유 시간권 테이블
CREATE TABLE user_passes (
    user_pass_id      INT AUTO_INCREMENT PRIMARY KEY,
    user_id           INT      NOT NULL,
    product_id        INT      NOT NULL,
    remaining_minutes INT      NOT NULL,
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_remaining_minutes CHECK (remaining_minutes >= 0),
    CONSTRAINT fk_user_passes_user
        FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT fk_user_passes_product
        FOREIGN KEY (product_id) REFERENCES products (product_id) ON DELETE RESTRICT
);

-- 6. 좌석 입실·퇴실·이동 이력 테이블 (동일 좌석 중복 입실 방지 포함)
CREATE TABLE seat_usages (
    usage_id         INT AUTO_INCREMENT PRIMARY KEY,
    seat_id          INT      NOT NULL,
    user_pass_id     INT      NOT NULL,
    check_in_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    check_out_at     DATETIME NULL,
    deducted_minutes INT      NOT NULL DEFAULT 0,
    CONSTRAINT chk_deducted_minutes CHECK (deducted_minutes >= 0),
    CONSTRAINT fk_seat_usages_seat
        FOREIGN KEY (seat_id) REFERENCES seats (seat_id) ON DELETE RESTRICT,
    CONSTRAINT fk_seat_usages_pass
        FOREIGN KEY (user_pass_id) REFERENCES user_passes (user_pass_id) ON DELETE CASCADE
);

-- 7. 인덱스
CREATE INDEX idx_seat_usages_active ON seat_usages (seat_id, check_out_at);
CREATE INDEX idx_user_passes_active ON user_passes (user_id, remaining_minutes);

-- 동일 좌석 중복 입실 방지: "이용 중(check_out_at IS NULL)" 기록은 좌석당 1건만 허용
--   MySQL 8.0.13+ 함수 인덱스. 퇴실한 기록은 식의 결과가 NULL 이라 UNIQUE 검사에서 빠집니다.
--   (다른 컬럼으로 계산되는 컬럼을 테이블에 두면 이행적 함수 종속이 생겨 3NF 에 어긋나므로,
--    컬럼 없이 인덱스만으로 같은 규칙을 지킵니다.)
CREATE UNIQUE INDEX uq_seat_usages_one_active_per_seat
    ON seat_usages ((CASE WHEN check_out_at IS NULL THEN seat_id END));

-- 8. 초기 샘플 데이터
INSERT INTO admins (login_id, password_hash) VALUES
    ('admin', 'hashed_admin_pw');

INSERT INTO users (login_id, password_hash, name) VALUES
    ('user1', 'hashed_user_pw1', '김민수'),
    ('user2', 'hashed_user_pw2', '이지은');

INSERT INTO products (name, provide_minutes, price) VALUES
    ('2시간권', 120, 3000),
    ('10시간권', 600, 12000),
    ('50시간권', 3000, 50000);

INSERT INTO seats (seat_number, pos_x, pos_y, condition_status) VALUES
    ('A-01', 1, 1, 'NORMAL'),
    ('A-02', 2, 1, 'NORMAL'),
    ('A-03', 3, 1, 'MAINTENANCE'),
    ('B-01', 1, 2, 'NORMAL'),
    ('B-02', 2, 2, 'NORMAL'),
    ('B-03', 3, 2, 'NORMAL'),
    ('C-01', 1, 3, 'NORMAL'),
    ('C-02', 2, 3, 'NORMAL'),
    ('C-03', 3, 3, 'NORMAL');

INSERT INTO user_passes (user_id, product_id, remaining_minutes) VALUES
    (1, 2, 600);

INSERT INTO seat_usages (seat_id, user_pass_id, check_in_at) VALUES
    (1, 1, NOW());
