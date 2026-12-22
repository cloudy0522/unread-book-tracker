BEGIN;

ALTER TABLE "User"
    ADD COLUMN "username" TEXT,
    ADD COLUMN "passwordHash" TEXT,
    ADD COLUMN "name" TEXT,
    ADD COLUMN "gender" TEXT,
    ADD COLUMN "age" INTEGER,
    ALTER COLUMN "dailyCapacity" SET DEFAULT 30;

UPDATE "User"
SET "username" = 'user_' || "id",
    "passwordHash" = '',
    "name" = '사용자';

ALTER TABLE "User"
    ALTER COLUMN "username" SET NOT NULL,
    ALTER COLUMN "passwordHash" SET NOT NULL,
    ALTER COLUMN "name" SET NOT NULL;

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

ALTER TABLE "Book" ADD COLUMN "coverUrl" TEXT;

ALTER TABLE "UserBook"
    ADD COLUMN "isBorrowed" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "rate" INTEGER;

COMMIT;
