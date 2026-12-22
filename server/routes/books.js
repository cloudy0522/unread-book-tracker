import express from "express";
import { prisma } from "../db.js";
import { formatDateOnly, getTodayKstString, serializeUserBook } from "../lib/bookSerializer.js";
import { toDbDate } from "../lib/date.ts";
import requireAuth from "../middleware/requireAuth.js";

const router = express.Router();
router.use(requireAuth);

const notFound = { message: "책을 찾을 수 없습니다." };
const missingDueDate = "빌린 책은 반납 날짜(dueDate)를 입력해야 합니다.";

// 등록과 수정 시 같은 규칙을 적용하고, 생략한 필드는 수정하지 않는다.
function parseBookFields(body, totalPage, existing = {}) {
    const { nowPage, isBorrowed, dueDate, rate, coverUrl } = body;
    const data = {};
    if (nowPage !== undefined) {
        if (!Number.isInteger(nowPage) || nowPage < 0 || nowPage > totalPage) {
            return { error: "현재 쪽수는 0 이상, 총 쪽수 이하의 정수여야 합니다." };
        }
        data.nowPage = nowPage;
    }
    if (rate !== undefined) {
        if (rate !== null && (!Number.isInteger(rate) || rate < 0 || rate > 10)) {
            return { error: "평점은 0~10 사이의 정수여야 합니다." };
        }
        data.rate = rate;
    }
    if (isBorrowed !== undefined) {
        if (typeof isBorrowed !== "boolean") {
            return { error: "isBorrowed는 불리언이어야 합니다." };
        }
        data.isBorrowed = isBorrowed;
        if (!isBorrowed && dueDate === undefined) data.dueDate = null;
    }
    const borrowed = isBorrowed ?? existing.isBorrowed;
    if (dueDate === null || dueDate === "") {
        data.dueDate = null;
    } else if (dueDate !== undefined) {
        if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
            return { error: borrowed ? missingDueDate : "dueDate는 YYYY-MM-DD 형식이어야 합니다." };
        }
        const parsed = toDbDate(dueDate);
        // 2026-02-31처럼 달력에 없는 날짜가 자동 보정된 경우 차단
        if (!Number.isFinite(parsed.getTime()) || parsed.getUTCFullYear() < 1 || formatDateOnly(parsed) !== dueDate) {
            return { error: borrowed ? missingDueDate : "존재하지 않는 날짜입니다." };
        }
        data.dueDate = parsed;
    }
    if (borrowed && !(dueDate === undefined ? existing.dueDate : data.dueDate)) {
        return { error: missingDueDate };
    }

    let cover;
    if (coverUrl !== undefined) {
        if (coverUrl !== null && typeof coverUrl !== "string") {
            return { error: "coverUrl은 문자열이어야 합니다." };
        }
        cover = coverUrl?.trim() || null;
        if (cover && !/^(https?:\/\/|\/)/i.test(cover)) {
            return { error: "coverUrl은 http://, https:// 또는 /로 시작해야 합니다." };
        }
    }
    return { data, cover };
}

router.get("/", async (req, res) => {
    const list = await prisma.userBook.findMany({
        where: { userId: req.user.id },
        include: { book: true },
        orderBy: [{ createdAt: "desc" }],
    });
    return res.json({ data: list.map(serializeUserBook) });
});

router.get("/:id", async (req, res) => {
    const userBook = await prisma.userBook.findUnique({
        where: { id: req.params.id, userId: req.user.id },
        include: { book: true },
    });
    if (!userBook) return res.status(404).json(notFound);
    return res.json({ data: serializeUserBook(userBook) });
});

router.post("/", async (req, res) => {
    const body = req.body ?? {};
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const author = typeof body.author === "string" ? body.author.trim() : "";
    const { totalPage } = body;
    if (!title) return res.status(400).json({ message: "책 제목은 필수입니다." });
    if (!author) return res.status(400).json({ message: "저자는 필수입니다." });
    if (!Number.isInteger(totalPage) || totalPage < 1 || totalPage > 2_147_483_647) {
        return res.status(400).json({ message: "총 쪽수는 1 이상의 정수여야 합니다." });
    }
    const { data, cover, error } = parseBookFields(body, totalPage);
    if (error) return res.status(400).json({ message: error });

    try {
        const userBook = await prisma.$transaction(async (tx) => {
            const key = { title, author, totalPage };
            const book = await tx.book.upsert({
                where: { title_author_totalPage: key },
                // 빈 update 대신 같은 제목을 지정해 PostgreSQL의 원자적 upsert를 사용한다.
                update: { title },
                create: { ...key, coverUrl: cover ?? null },
            });
            if (!book.coverUrl && cover) {
                await tx.book.updateMany({
                    where: { id: book.id, coverUrl: book.coverUrl },
                    data: { coverUrl: cover },
                });
            }
            return tx.userBook.create({
                data: {
                    ...data,
                    userId: req.user.id,
                    bookId: book.id,
                    lastReadAt: data.nowPage > 0 ? new Date() : null,
                },
                include: { book: true },
            });
        });
        return res.status(201).json({ message: "책이 등록되었습니다.", data: serializeUserBook(userBook) });
    } catch (err) {
        if (err.code === "P2002") {
            return res.status(409).json({ message: "책이 이미 서재에 등록되어 있습니다." });
        }
        throw err;
    }
});

router.patch("/:id", async (req, res) => {
    const where = { id: req.params.id, userId: req.user.id };
    const existing = await prisma.userBook.findUnique({ where, include: { book: true } });
    if (!existing) return res.status(404).json(notFound);

    const body = req.body ?? {};
    const { totalPage } = existing.book;
    const { data, cover, error } = parseBookFields(body, totalPage, existing);
    if (error) return res.status(400).json({ message: error });
    if (body.isAbandoned !== undefined) {
        if (typeof body.isAbandoned !== "boolean") {
            return res.status(400).json({ message: "isAbandoned는 불리언이어야 합니다." });
        }
        data.isAbandoned = body.isAbandoned;
    }
    const nextNowPage = data.nowPage ?? existing.nowPage;
    const wasFinished = existing.nowPage >= totalPage;
    const willBeFinished = nextNowPage >= totalPage;
    const newlyFinished = willBeFinished && !wasFinished;
    if (willBeFinished) data.isAbandoned = false;
    if (nextNowPage !== existing.nowPage) data.lastReadAt = new Date();

    const updated = await prisma.$transaction(async (tx) => {
        if (cover !== undefined) {
            await tx.book.update({ where: { id: existing.bookId }, data: { coverUrl: cover } });
        }
        const userBook = await tx.userBook.update({ where, data, include: { book: true } });
        const goalDate = toDbDate(getTodayKstString());
        const goal = await tx.dailyGoal.findUnique({
            where: { userBookId_goalDate: { userBookId: existing.id, goalDate } },
        });
        if (goal && (nextNowPage >= goal.toPage || nextNowPage < existing.nowPage)) {
            await tx.dailyGoal.update({
                where: { id: goal.id },
                data: { isDone: nextNowPage >= goal.toPage },
            });
        }
        return userBook;
    });
    return res.json({
        message: newlyFinished ? "완독을 축하합니다! 다 읽은 책으로 이동했습니다." : "독서 기록이 저장되었습니다.",
        newlyFinished,
        data: serializeUserBook(updated),
    });
});

router.delete("/:id", async (req, res) => {
    const { count } = await prisma.userBook.deleteMany({
        where: { id: req.params.id, userId: req.user.id },
    });
    if (!count) return res.status(404).json(notFound);
    return res.json({ message: "책이 서재에서 삭제되었습니다." });
});

export default router;
