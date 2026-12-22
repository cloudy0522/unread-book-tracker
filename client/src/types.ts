export type Gender = "male" | "female" | "other";

export type User = {
  id: string;
  username: string;
  name: string;
  gender: Gender | null;
  age: number | null;
  dailyCapacity: number;
  createdAt: string;
};

export type ReadingStatus = "unread" | "reading" | "finished" | "abandoned";

export type UserBook = {
  id: string;
  bookId: string;
  title: string;
  author: string;
  coverUrl: string;
  totalPage: number;
  nowPage: number;
  progressPercent: number;
  readingStatus: ReadingStatus;
  isFinished: boolean;
  isBorrowed: boolean;
  dueDate: string | null; // YYYY-MM-DD
  dDay: number | null;    // >0: days left (D-N), 0: D-Day, <0: overdue (D+N)
  isAbandoned: boolean;
  rate: number | null;    // 0..10 (half-star scale = rate / 2)
  createdAt: string;
  lastReadAt: string | null;
};

export type Goal = {
  id: string;
  userBookId: string;
  fromPage: number;
  toPage: number;
  isDone: boolean;
  book: UserBook;
};
