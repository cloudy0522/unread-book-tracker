import { daysBetween } from "./date.ts";

const kstDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
});

export function getTodayKstString() {
    return kstDate.format(new Date());
}

export function formatDateOnly(date) {
    return date ? date.toISOString().slice(0, 10) : null;
}

export function computeDDay(dueDateStr) {
    return dueDateStr ? daysBetween(getTodayKstString(), dueDateStr) : null;
}

export function serializeUserBook(userBook) {
    const { book, nowPage } = userBook;
    const { totalPage } = book;
    const isFinished = totalPage > 0 && nowPage >= totalPage;
    const progressPercent = totalPage > 0 ? Math.round((nowPage / totalPage) * 1000) / 10 : 0;
    let readingStatus = "unread";
    if (isFinished) readingStatus = "finished";
    else if (userBook.isAbandoned) readingStatus = "abandoned";
    else if (nowPage > 0) readingStatus = "reading";

    const dueDate = formatDateOnly(userBook.dueDate);
    return {
        id: userBook.id,
        bookId: userBook.bookId,
        title: book.title,
        author: book.author,
        coverUrl: book.coverUrl ?? "",
        totalPage,
        nowPage,
        progressPercent,
        readingStatus,
        isFinished,
        isBorrowed: Boolean(userBook.isBorrowed || userBook.dueDate),
        dueDate,
        dDay: computeDDay(dueDate),
        isAbandoned: userBook.isAbandoned,
        rate: userBook.rate ?? null,
        createdAt: formatDateOnly(userBook.createdAt),
        lastReadAt: userBook.lastReadAt ? userBook.lastReadAt.toISOString() : null,
    };
}
