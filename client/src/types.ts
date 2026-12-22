export type Book = {
  title: string;
  author: string;
  id: string;
  totalPage: number;
};

export type UserBook = {
  id: string;
  nowPage: number;
  isAbandoned: boolean;
  createdAt?: Date; //대출/구매/등록 날짜
  dueDate?: Date; //대출 도서 반납기한
  lastReadAt?: Date; //마지막으로 읽은 날짜
  book: Book;
};

export type Goal = {
  id: string;
  userBook: UserBook;
  fromPage: number;
  toPage: number;
  isDone: boolean;
};
