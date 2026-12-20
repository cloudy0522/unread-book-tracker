# 로컬 DB (PostgreSQL + Prisma) 설정 가이드

각자 컴퓨터에서 개발용 로컬DB를 준비하고 서버랑 연결하는 방법을 정리한 문서입니다.

아래는 거의 코덱스로 썼습니다.


## 1. 사전 준비
- **Node.js**: `v24.22.1` (프로젝트 기준 버전)
- **PostgreSQL**: 로컬에 설치 및 실행 (기본 포트 `5432`)

## 2. 로컬 데이터베이스 생성
PostgreSQL(pgAdmin 또는 `psql`)에서 아래 이름의 빈 데이터베이스를 만들어 주세요.

- DB 이름: `unread_book_tracker`

예시 (`psql` 사용 시):
```sql
CREATE DATABASE unread_book_tracker;
```

## 3. 서버 패키지 설치
터미널에서 `server` 폴더로 이동한 뒤 패키지를 설치합니다.

```bash
cd server
npm install
```

## 4. 환경변수(`.env`) 파일 설정
1. `server/.env.example` 파일을 복사해서 같은 위치에 `server/.env` 파일을 만듭니다.
2. `server/.env` 안의 `your_password`를 본인의 로컬 PostgreSQL 비밀번호로 수정합니다.

```env
DATABASE_URL="postgresql://postgres:본인비밀번호@localhost:5432/unread_book_tracker?schema=public"
```

> ⚠️ **주의:** 실제 비밀번호가 담긴 `server/.env` 파일은 절대 Git에 커밋하지 마세요!

## 5. 마이그레이션 적용 및 Prisma Client 생성
`server` 폴더에서 아래 두 명령어를 순서대로 실행합니다.
(우리 프로젝트 설정 파일명이 `prisma7.config.ts`이므로 `--config` 옵션을 꼭 붙여주세요.)

```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
```

- `migrate deploy`: 팀에 공유된 테이블 구조(마이그레이션)를 내 로컬 DB에 그대로 생성합니다.
- `generate`: 코드에서 DB를 다룰 수 있게 해주는 `server/generated/prisma/` 파일을 생성합니다.

## 6. 코드에서 DB 사용하기
새로 `PrismaClient`를 만들지 말고, 공통 인스턴스인 `server/db.js`를 불러와서 사용해 주세요.

```js
import { prisma } from "./db.js"; // 위치에 맞게 상대 경로 조정
```

## 7. 주의사항
- **기존 데이터가 있는 로컬 DB인 경우**: `20261128070924_split_book_and_user_book` 마이그레이션은 기존 데이터를 새 테이블로 자동 이전하지 않습니다. 테스트용 로컬 DB라면 초기화 후 다시 적용하는 것을 권장합니다.
  ```bash
  npx prisma migrate reset --config prisma7.config.ts
  ```
- **테이블 구조(스키마) 변경이 필요할 때**: 다른 기능에 영향을 줄 수 있으니 `schema.prisma`를 직접 수정하기 전에 DB 담당자와 먼저 상의해 주세요.

근데 이거는 아마 지금 이전 스키마로 로컬db 만드신분 없을테니까 신경 안쓰서도 될것같습니다.
만약 나중에 스키마 바꾸게 되면 그떄 이거 하시면 됩니다.
