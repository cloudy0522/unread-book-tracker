import { prisma } from "../db.js";

type UserBookWithBook = {
  id: string;
  userId: string;
  bookId: string;
  nowPage: number;
  createdAt: Date;
  dueDate?: Date | null;
  lastReadAt: Date | null;
  isAbandoned: boolean;
  book: {
    title: string;
    author: string;
    totalPage: number;
  };
};

type goal = {
  userBookId: string;
  goalDate: Date;
  fromPage: number;
  toPage: number;
  isDone: boolean;
};

//독서 목표 구하는 함수
export async function getTodayGoals(userId: string) {
  //db 읽어서 calDailyGoals 호출

  const today = new Date(
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }),
  ); //db가 utc임

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { dailyCapacity: true },
  });
  if (!user) throw new Error("Cannot find User");

  // 기존 목표 조회
  let goals = await prisma.dailyGoal.findMany({
    where: { goalDate: today, userBook: { userId } },
    include: { userBook: { include: { book: true } } },
  });

  // 없으면 목표 생성해서 등록 - dailyGoal에 @@unique 있어서 중복요청 방지는 안 넣음
  if (goals.length === 0) {
    const UserBookWithBooks = await prisma.userBook.findMany({
      where: { userId, isAbandoned: false },
      include: { book: true },
    });
    const order = planReadingOrder(
      UserBookWithBooks,
      user.dailyCapacity,
      today,
    );
    const newGoals = assignDailyGoals(order, user.dailyCapacity, today);
    await prisma.dailyGoal.createMany({
      data: newGoals,
      skipDuplicates: true,
    });
    goals = await prisma.dailyGoal.findMany({
      where: { goalDate: today, userBook: { userId } },
      include: { userBook: { include: { book: true } } },
    });
  }

  return {
    date: today,
    goals: goals.map((g) => ({
      id: g.id,
      userBookId: g.userBookId,
      fromPage: g.fromPage,
      toPage: g.toPage,
      isDone: g.isDone,
      book: {
        ...g.userBook.book,
        dueDate: g.userBook.dueDate ? g.userBook.dueDate.getTime() : null,
        // Date를 어떤 형식으로 전송해야 할지 고민이네요
      },
    })),
  };
}

const planReadingOrder = (
  UserBookWithBooks: UserBookWithBook[],
  dailyCapacity: number,
  today: Date,
) => {
  /*
    return: 정렬된 UserBookWithBooks[]
    dailyCapacity: 하루에 읽을 수 있는 쪽수
     */

  let order: UserBookWithBook[] = [];

  const active = UserBookWithBooks.filter(
    (b) => /* !b.isAbandoned && */ remainingPages(b) > 0,
  ).sort((a, b) => {
    // 1. 최근에 읽은 순 2. 진행률이 높은 3. 오래 방치된 순
    const r = byRecentRead(a, b);
    if (r === 0) {
      let p =
        a.nowPage / Math.max(1, b.book.totalPage) -
        b.nowPage / Math.max(1, a.book.totalPage);
      return p == 0 ? a.createdAt.getTime() - b.createdAt.getTime() : p;
    } else return r;
  });

  // 빌린 책 목록 (마감 가까운 순)
  const borrowed: UserBookWithBook[] = [];
  const owned: UserBookWithBook[] = [];
  for (const b of active) {
    (b.dueDate != null ? borrowed : owned).push(b);
  }
  borrowed.sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime());

  if (borrowed.length === 0) {
    order = active;
  } else {
    let remaining = Number.MAX_SAFE_INTEGER; // 빌린 책을 다 읽고 남는 여유 일자
    let totalPages = 0;
    for (const book of borrowed) {
      totalPages += remainingPages(book);
      remaining = Math.min(
        remaining,
        Math.ceil((book.dueDate!.getTime() - today.getTime()) / 86_400_000) -
          Math.ceil(totalPages / dailyCapacity),
      );
    }
    if (remaining > Math.ceil(remainingPages(active[0]) / dailyCapacity)) {
      order = [
        ...active.slice(0, 1),
        ...borrowed.filter((b) => b.id != active[0].id),
        ...(active[0].dueDate ? owned : owned.slice(1)),
      ];
    } else if (remaining >= 0) {
      order = [...borrowed, ...owned];
    } else {
      // 기간 내에 다 읽을 수 없는 경우
      order = [...borrowed, ...owned];
    }
  }

  return order;
};

const assignDailyGoals = (
  order: UserBookWithBook[],
  dailyCapacity: number,
  today: Date,
) => {
  let remainingCapa = dailyCapacity;
  let goals: goal[] = [];
  for (const book of order) {
    if (remainingPages(book) >= remainingCapa) {
      goals.push({
        userBookId: book.id,
        goalDate: today,
        fromPage: book.nowPage,
        toPage: book.nowPage + remainingCapa,
        isDone: false,
      });
      break;
    } else {
      goals.push({
        userBookId: book.id,
        goalDate: today,
        fromPage: book.nowPage,
        toPage: book.book.totalPage,
        isDone: false,
      });
      remainingCapa -= remainingPages(book);
    }
  }
  return goals;
};

// 보조함수
// 남은 쪽수
const remainingPages = (userBookWithBook: UserBookWithBook) =>
  userBookWithBook.book.totalPage - userBookWithBook.nowPage;

//최근에 읽은 순서로 정렬하기 위한 함수
const byRecentRead = (a: UserBookWithBook, b: UserBookWithBook) =>
  (b.lastReadAt?.getTime() ?? 0) - (a.lastReadAt?.getTime() ?? 0);
