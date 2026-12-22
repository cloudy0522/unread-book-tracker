import { prisma } from "../db.js";
import type { Prisma } from "../generated/prisma/client.ts";
import { getTodayKstString, serializeUserBook } from "../lib/bookSerializer.js";
import { toDbDate } from "../lib/date.ts";

const include = { userBook: { include: { book: true } } } as const;
type GoalWithBook = Prisma.DailyGoalGetPayload<{ include: typeof include }>;
type UserBookWithBook = GoalWithBook["userBook"];

function serializeGoal(goal: GoalWithBook) {
  return {
    id: goal.id,
    userBookId: goal.userBookId,
    fromPage: goal.fromPage,
    toPage: goal.toPage,
    isDone: goal.isDone,
    book: serializeUserBook(goal.userBook),
  };
}

async function loadTodayGoals(db: Prisma.TransactionClient, userId: string, recalculate: boolean) {
  const date = getTodayKstString();
  const today = toDbDate(date);
  const where = { goalDate: today, userBook: { userId } };
  if (recalculate) await db.dailyGoal.deleteMany({ where });

  let goals = await db.dailyGoal.findMany({ where, include });
  if (goals.length === 0) {
    const { dailyCapacity } = await db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { dailyCapacity: true },
    });
    const capacity = Math.max(1, dailyCapacity);
    const books = await db.userBook.findMany({
      where: { userId, isAbandoned: false },
      include: { book: true },
    });
    const order = planReadingOrder(books, capacity, today);
    const newGoals = assignDailyGoals(order, capacity, today);
    if (newGoals.length > 0) {
      await db.dailyGoal.createMany({ data: newGoals, skipDuplicates: true });
      goals = await db.dailyGoal.findMany({ where, include });
    }
  }
  return { date, goals: goals.map(serializeGoal) };
}

export function getTodayGoals(userId: string) {
  return loadTodayGoals(prisma, userId, false);
}

export function recalculateTodayGoals(userId: string) {
  return prisma.$transaction((tx) => loadTodayGoals(tx, userId, true));
}

export function toggleGoalDone(userId: string, goalId: string) {
  return prisma.$transaction(async (tx) => {
    const goal = await tx.dailyGoal.findUnique({ where: { id: goalId }, include });
    if (!goal || goal.userBook.userId !== userId) return null;

    const nextIsDone = !goal.isDone;
    const { userBook, toPage } = goal;
    if (nextIsDone && userBook.nowPage < toPage) {
      const { totalPage } = userBook.book;
      const nowPage = Math.min(totalPage, toPage);
      await tx.userBook.update({
        where: { id: userBook.id },
        data: {
          nowPage,
          lastReadAt: new Date(),
          ...(nowPage >= totalPage ? { isAbandoned: false } : {}),
        },
      });
    }
    const updated = await tx.dailyGoal.update({
      where: { id: goalId },
      data: { isDone: nextIsDone },
      include,
    });
    const serialized = serializeGoal(updated);
    return { goal: serialized, userBook: serialized.book };
  });
}

const remainingPages = (book: UserBookWithBook) => book.book.totalPage - book.nowPage;

function planReadingOrder(books: UserBookWithBook[], capacity: number, today: Date) {
  const active = books.filter((b) => !b.isAbandoned && remainingPages(b) > 0);
  if (active.length === 0) return [];

  // 최근에 읽은 순, 진행률이 높은 순, 먼저 등록한 순
  active.sort((a, b) => {
    const recent = (b.lastReadAt?.getTime() ?? 0) - (a.lastReadAt?.getTime() ?? 0);
    if (recent !== 0) return recent;
    const p =
      b.nowPage / Math.max(1, b.book.totalPage) -
      a.nowPage / Math.max(1, a.book.totalPage);
    return p || a.createdAt.getTime() - b.createdAt.getTime();
  });

  const borrowed = active.filter((b) => b.dueDate !== null);
  if (borrowed.length === 0) return active;
  borrowed.sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime());

  // 반납 기한까지 여유가 있으면 최근에 읽은 책을 먼저 배정한다.
  let remainingDays = Infinity;
  let totalPages = 0;
  for (const book of borrowed) {
    totalPages += remainingPages(book);
    const daysUntilDue = Math.ceil((book.dueDate!.getTime() - today.getTime()) / 86_400_000);
    remainingDays = Math.min(remainingDays, daysUntilDue - Math.ceil(totalPages / capacity));
  }
  const order = [...borrowed, ...active.filter((b) => b.dueDate === null)];
  const first = active[0];
  if (remainingDays > Math.ceil(remainingPages(first) / capacity)) {
    return [first, ...order.filter((b) => b.id !== first.id)];
  }
  return order;
}

function assignDailyGoals(order: UserBookWithBook[], capacity: number, today: Date) {
  let remaining = capacity;
  const goals: Prisma.DailyGoalCreateManyInput[] = [];
  for (const book of order) {
    const pages = Math.min(remainingPages(book), remaining);
    goals.push({
      userBookId: book.id,
      goalDate: today,
      fromPage: book.nowPage,
      toPage: book.nowPage + pages,
      isDone: false,
    });
    remaining -= pages;
    if (remaining === 0) break;
  }
  return goals;
}
