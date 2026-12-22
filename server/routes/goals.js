import express from "express";
import { prisma } from "../db.js";
import { getTodayGoals } from "../services/goalService.js";

const router = express.Router();

// TODO: 인증 추가

//일일 목표 가져오기
/*{
    date: Date,
    goals: {
      id
      userBookId
      fromPage
      toPage
      isDone
      book: {
      },
    }
  }
   */
router.get("/today", async (req, res) => {
  const { userId } = req.query; // 인증 추가되면 바꾸기
  if (typeof userId !== "string")
    return res.status(400).json({ message: "userId는 필수입니다." });
  try {
    res.json({ data: await getTodayGoals(userId) });
  } catch (err) {
    if (err.message == "Cannot find User") {
      res.status(404).json({ message: "사용자를 찾을 수 없습니다." });
    } else {
      res.status(500).json({ message: "내부 서버 오류" });
    }
  }
});

// 목표 달성 및 취소
router.patch("/:goalId", async (req, res) => {
  const { goalId } = req.params;
  const { isDone } = req.body ?? {};

  if (typeof goalId !== "string") {
    return res.status(400).json({ message: "goalId가 잘못되었습니다." });
  }
  if (typeof isDone !== "boolean")
    return res.status(400).json({ message: "isDone이 잘못되었습니다." });

  try {
    const updatedGoal = await prisma.$transaction(async (tx) => {
      const goal = await tx.dailyGoal.findFirst({
        where: { id: goalId },
        include: { userBook: { include: { book: true } } }, //전체 쪽수 초과 방지 목적(db를 믿어도 된다면 지워도 됨)
      });
      if (!goal) throw new Error("목표를 찾을 수 없습니다.");

      if (goal.isDone !== isDone) {
        const { nowPage } = goal.userBook;
        const nextPage = isDone
          ? Math.max(
              nowPage,
              Math.min(goal.toPage, goal.userBook.book.totalPage),
            ) // 전체 쪽수 초과 방지(db를 믿어도 된다면 지워도 됨), 목표보다 더 읽어 둔 경우는 유지
          : nowPage === goal.toPage
            ? goal.fromPage // 올린 만큼 되돌림
            : nowPage;

        //읽음 상태 갱신
        await tx.userBook.update({
          where: { id: goal.userBookId },
          data: {
            nowPage: nextPage,
            ...(isDone && { lastReadAt: new Date() }),
          },
        });
        await tx.dailyGoal.update({
          where: { id: goal.id },
          data: { isDone },
        });
      }

      return await tx.dailyGoal.findUniqueOrThrow({
        where: { id: goal.id },
      });
    });
    res.json({ data: updatedGoal });
  } catch (err) {
    res.status(500).json({ message: "내부 서버 오류" });
  }
});

export default router;
