import { prisma } from "./db.js";
import { toDbDate } from "./lib/date.js";
type UserBookWithBook = {
  id: string;
  userId: string;
  bookId: string;
  nowPage: number;
  createdAt: Date;
  dueDate?: Date;
  lastReadAt: Date;
  isAbandoned: boolean;
  book: {
    title: string;
    author: string;
    totalPages: number;
  };
};

//독서 목표 구하는 함수
const getTodayGoals = async (userId: string) => {
  //db 읽어서 calDailyGoals 호출
  //날짜가 바뀌었을 때만 새 goal을 구하도록
  const today = new Date();

  const [user, UserBookWithBooks] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { dailyCapacity: true },
    }),
    prisma.UserBook.findMany({ where: { userId }, include: { book: true } }),
  ]);
  if (!user) throw new Error("Cannot find User");

  // 이미 오늘 목표가 있는지 확인
  const existingGoals = await prisma.dailyGoal.findMany({
    where: { today, UserBookWithBook: { userId } },
  });

  // 없으면 목표 생성해서 등록
  if (existingGoals === 0) {
    const order = planReadingOrder(
      UserBookWithBooks,
      user.dailyCapacity,
      today,
    );
    const newGoals = assignDailyGoals(order, user.dailyCapacity);
    await prisma.dailyGoal.createMany({
      data: newGoals,
      skipDuplicates: true,
    });
  }
  const goals = await prisma.dailyGoal.findMany({
    where: { today, UserBookWithBook: { userId } },
    include: { UserBookWithBook: { include: { book: true } } }, //책 정보까지 같이 가져옴
  });

  return {
    date: today,
    goals: goals.map((g) => ({
      id: g.id,
      bookId: g.bookId,
      fromPage: g.fromPage,
      toPage: g.toPage,
      isDone: g.isDone,
      book: {
        ...g.book,
        dueDate: g.book.dueDate ? g.book.dueDate.getTime() : null,
        // Date를 어떤 형식으로 전송해야 할지 고민이네요
      },
    })),
  };
};

// 남은 쪽수
const remainingPages = (userBookWithBook: UserBookWithBook) =>
  userBookWithBook.book.totalPages - userBookWithBook.nowPage;

const planReadingOrder = (
  UserBookWithBooks: UserBookWithBook[],
  dailyCapacity: number,
  today: Date,
) => {
  /*
    dailyCapacity: 하루에 읽을 수 있는 쪽수
     */
  const active = UserBookWithBooks.filter(
    (b) => !b.isAbandoned && remainingPages(b) > 0,
  );

  //정렬용
  const byRecentRead = (a: UserBookWithBook, b: UserBookWithBook) =>
    (b.lastReadAt?.getTime() ?? 0) - (a.lastReadAt?.getTime() ?? 0);

  // 빌린 책 목록 (마감 가까운 순)
  const borrowed = active
    .filter((b) => b.dueDate != null)
    .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime());

  const bookSeq = [];
  /* 순서 구하기 
    if borrowedBook.length === 0
        readingBooks.length === 0 -> 가장 오래 방치된 책부터
        else -> 최근에 읽은 것부터

    else
        // borrowedBooks를 기간 내에 다 읽을 수 있는가? 지금 읽는 책을 다 읽고 시작해도 되는가?
            마감일이 가까운 것이 먼저 오도록 정렬
            여유일수 = 0
            for book in borrowedBooks
                전체 남은 쪽수 += book의 남은 쪽수
                여유 일수 = min(여유 일수,
                book의 마감일까지의 일수 - 올림(전체 남은 쪽수 / daliyCapacity) 
            if 여유일수 > 지금 읽고 있는 책을 다 읽는 데 필요한 일수
                지금 읽고 있는 책부터
            else if 여유일수 >= 0
                마감일이 가까운 것부터
            else (기간 내에 다 읽을 수 없는 경우)
                페널티를 최소화하는 방법... (minimaize total tardiness)
                    <- 이거 NP라서 오래 걸리는데 한번에 책을 잔뜩 빌리는 사람은 없겠지...?
*/

  //return Goal[]
};
const assignDailyGoals = (order: UserBookWithBook[], dailyCapacity: number) => {
  /* -> 함수 2
  for book in order
    if book의 남은 쪽수 > 하루에 읽을 수 있는 쪽수
        목표 생성
        break
   */
  return;
};
