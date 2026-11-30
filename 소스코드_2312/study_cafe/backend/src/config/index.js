/**
 * 파일: src/config/index.js
 * 역할: backend/.env 파일의 환경변수를 읽어서, 서버 전체에서 쓰는 설정 객체 하나로 묶어 줍니다.
 *       다른 파일들은 process.env 를 직접 읽지 않고 이 config 객체만 import 해서 사용합니다.
 */
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// 어느 폴더에서 실행하든 항상 backend/.env 를 읽도록 이 파일 기준 경로로 지정합니다.
const envPath = fileURLToPath(new URL('../../.env', import.meta.url));
dotenv.config({ path: envPath, quiet: true });

const config = {
  // API 서버 포트
  port: Number(process.env.PORT) || 4000,

  // MySQL 접속 정보
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'study_cafe',
  },

  // 로그인 토큰(JWT) 설정
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-only-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
};

export default config;
