import { prisma } from "./db.js";
import { hashPassword, verifyPassword } from "./lib/auth.js";
import { getTodayKstString } from "./lib/bookSerializer.js";
import { toDbDate } from "./lib/date.ts";

const today = toDbDate(getTodayKstString());
const offsetDate = (days) => new Date(today.getTime() + days * 86_400_000);

const samples = [
    {
        title: "죄와 벌",
        author: "표도르 도스토옙스키",
        totalPage: 650,
        nowPage: 260,
        dueDate: offsetDate(3),
    },
    {
        title: "데미안",
        author: "헤르만 헤세",
        totalPage: 220,
        nowPage: 0,
    },
    {
        title: "어린 왕자",
        author: "앙투안 드 생텍쥐페리",
        totalPage: 140,
        nowPage: 140,
        rate: 9,
    },
];

const legacySampleTitles = [
    "달빛 아래 서점",
    "시간을 걷는 사람",
    "작은 정원의 기록",
    "별을 찾는 지도",
    "바다가 보이는 방",
    "오래된 도시의 역사",
];

async function seed(tx) {
    const username = "demo";
    const password = "demo1234";
    const user = await tx.user.upsert({
        where: { username },
        update: {
            name: "강나루",
            dailyCapacity: 40,
        },
        create: {
            username,
            passwordHash: hashPassword(password),
            name: "강나루",
            gender: "other",
            age: 24,
            dailyCapacity: 40,
        },
    });
    if (!verifyPassword(password, user.passwordHash)) {
        throw new Error("기존 demo 계정의 비밀번호가 달라 샘플 데이터를 갱신하지 않았습니다.");
    }

    // 이전 시드 도서/목표 정리 후 3권의 고전문학 예시로 맞춤
    await tx.userBook.deleteMany({
        where: {
            userId: user.id,
            book: { title: { in: legacySampleTitles } },
        },
    });
    await tx.book.deleteMany({
        where: {
            title: { in: legacySampleTitles },
            userBooks: { none: {} },
        },
    });

    for (const { title, author, totalPage, nowPage, dueDate = null, rate = null, isAbandoned = false } of samples) {
        const key = { title, author, totalPage };
        const book = await tx.book.upsert({
            where: { title_author_totalPage: key },
            update: {},
            create: key,
        });
        const relation = { userId: user.id, bookId: book.id };
        await tx.userBook.upsert({
            where: { userId_bookId: relation },
            update: {},
            create: {
                ...relation,
                nowPage,
                dueDate,
                isBorrowed: dueDate !== null,
                rate,
                isAbandoned,
                lastReadAt: nowPage > 0 ? new Date() : null,
            },
        });
    }
}

try {
    await prisma.$transaction(seed);
    console.log("데모 서재(강나루 / 고전문학 3권)가 준비되었습니다.");
} catch (err) {
    console.error("데모 데이터 생성 오류:", err);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
