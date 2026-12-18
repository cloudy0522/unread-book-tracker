import express from "express";
import { prisma } from "../db.js";

const router = express.Router();

// 핸들러 함수
router.post("/", async (req, res) => {

    const {
        userId,
        title,
        author,
        totalPage,
        nowPage = 0,
        dueDate,
    } = req.body ?? {};

    // 1. 문자열 필수값 검사 (문자열인지 + 공백만 있는 건 아닌지)
    const trimmedUserId = typeof userId === "string" ? userId.trim() : "";
    const trimmedTitle = typeof title === "string" ? title.trim() : "";
    const trimmedAuthor = typeof author === "string" ? author.trim() : "";
    if (!trimmedUserId) {
        return res.status(400).json({ message: "userId는 필수입니다." });
    }
    if (!trimmedTitle) {
        return res.status(400).json({ message: "책 제목은 필수입니다." });
    }
    if (!trimmedAuthor) {
        return res.status(400).json({ message: "저자는 필수입니다." });
    }

    // 2. 쪽수 검사 (정수인지 + 범위가 맞는지)
    if (!Number.isInteger(totalPage) || totalPage < 1) {
        return res.status(400).json({ message: "총 쪽수는 1 이상의 정수여야 합니다." });
    }
    if (!Number.isInteger(nowPage) || nowPage < 0 || nowPage > totalPage) {
        return res.status(400).json({ message: "현재 쪽수는 0 이상, 총 쪽수 이하의 정수여야 합니다." });
    }

    // 3. 목표일 검사 (선택값이므로 값이 들어왔을 때만 YYYY-MM-DD 형식과 실제 날짜 확인)
    let parsedDueDate = null;
    if (dueDate !== undefined && dueDate !== null && dueDate !== "") {
        if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
            return res.status(400).json({ message: "dueDate는 YYYY-MM-DD 형식이어야 합니다." });
        }

        const [year, month, day] = dueDate.split("-").map(Number);
        parsedDueDate = new Date(Date.UTC(year, month - 1, day));

        // 2026-02-31처럼 달력에 없는 날짜가 자동 보정된 경우 차단
        const isSameDate =
            parsedDueDate.getUTCFullYear() === year &&
            parsedDueDate.getUTCMonth() === month - 1 &&
            parsedDueDate.getUTCDate() === day;

        if (!isSameDate) {
            return res.status(400).json({ message: "존재하지 않는 날짜입니다." });
        }
    }

    try {
        // 사용자 존재 여부 확인
        const user = await prisma.user.findUnique({
            where: { id: trimmedUserId },
        });
        if (!user) {
            return res.status(404).json({ message: "사용자를 찾을 수 없습니다." });
        }

        // 공통 book 조회 (없으면 새로 생성)
        const book = await prisma.book.upsert({
            where: {
                title_author_totalPage: {
                    title: trimmedTitle,
                    author: trimmedAuthor,
                    totalPage,
                },
            },
            update: {}, // 이미 등록된 책이면 기존 공통 정보 유지
            create: {
                title: trimmedTitle,
                author: trimmedAuthor,
                totalPage,
            },
        });

        // nowPage가 totalPage를 넘는지 검사
        if (nowPage > book.totalPage) {
            return res.status(400).json({
                message: `현재 쪽수는 책의 총 쪽수(${book.totalPage})를 초과할 수 없습니다.`
            })
        }

        // 사용자 서재(UserBook)에 등록
        const userBook = await prisma.userBook.create({
            data: {
                userId: trimmedUserId,
                bookId: book.id,
                nowPage,
                dueDate: parsedDueDate,
            },
            include: {
                book: true,
            },
        });

        return res.status(201).json({
            message: "책이 등록되었습니다.",
            data: userBook,
        });
    } catch (error) {
        if (error?.code === "P2002") { // prisma - unique 규칙 위반.
            return res.status(409).json({
                message: "책이 이미 서재에 등록되어 있습니다."
            });
        }

        console.error("책 등록 오류:", error);
        return res.status(500).json({
            message: "책 등록 중 서버 오류가 발생했습니다.",
        });
    }

})

export default router;