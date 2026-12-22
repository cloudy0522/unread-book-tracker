import { useState } from "react";
import { Button, Group, NativeSelect, Paper, Progress, Rating, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import type { UserBook } from "../types";
import { formatPageProgress, getStatusMeta } from "../utils/bookFormat";
import { BookBadges, Cover } from "./BookDisplay";

const statuses = ["reading", "unread", "finished", "abandoned"] as const;
const filters = [
  { label: "전체", value: "all" },
  ...statuses.map((value) => ({ label: getStatusMeta(value).label, value })),
  { label: "대출 중", value: "borrowed" },
];
const sorts = ["마감 임박순", "최근 읽은 순", "진행률 높은 순", "최신 등록순"];

function matches(book: UserBook, filter: string) {
  if (filter === "borrowed") return book.isBorrowed;
  return filter === "all" || filter === book.readingStatus;
}

function compare(a: UserBook, b: UserBook, sort: string) {
  switch (sort) {
    case "마감 임박순":
      return (a.dDay ?? Number.MAX_SAFE_INTEGER) - (b.dDay ?? Number.MAX_SAFE_INTEGER);
    case "최근 읽은 순":
      return (b.lastReadAt ? Date.parse(b.lastReadAt) : 0) - (a.lastReadAt ? Date.parse(a.lastReadAt) : 0);
    case "진행률 높은 순":
      return b.progressPercent - a.progressPercent;
    default:
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  }
}

type Props = { books: UserBook[]; filter: string; onFilter: (value: string) => void };

export default function MyLibrary({ books, filter, onFilter }: Props) {
  const [sort, setSort] = useState(sorts[0]);
  const selected = filters.some(({ value }) => value === filter) ? filter : "all";
  const shown = books.filter((book) => matches(book, selected)).sort((a, b) => compare(a, b, sort));

  return (
    <Stack component="section" gap="lg">
      <div className="stats" aria-label="서재 요약">
        {filters.filter(({ value }) => value !== "abandoned").map(({ label, value }) => (
          <button type="button" key={value} aria-pressed={selected === value} onClick={() => onFilter(value)}>
            <span>{label}</span>
            <strong>{books.filter((book) => matches(book, value)).length}권</strong>
          </button>
        ))}
      </div>
      <div className="library-tools">
        <Title order={2} size="h3">내 서재</Title>
        <Group gap="xs" wrap="nowrap" className="filters">
          <NativeSelect aria-label="서재 필터" value={selected} data={filters}
            onChange={(event) => onFilter(event.currentTarget.value)} />
          <NativeSelect aria-label="정렬 순서" value={sort} data={sorts}
            onChange={(event) => setSort(event.currentTarget.value)} />
        </Group>
        <Button component={Link} to="/books/new">+ 책 등록하기</Button>
      </div>
      {shown.length === 0 ? (
        <Paper withBorder p="xl" ta="center">
          <Text c="dimmed">{books.length ? "조건에 해당하는 책이 없어요." : "아직 등록된 책이 없어요."}</Text>
          {books.length > 0 && <Button variant="subtle" mt="xs" onClick={() => onFilter("all")}>전체 보기</Button>}
        </Paper>
      ) : (
        <div className="books">
          {shown.map((book) => (
            <Link key={book.id} className="book-card" to={`/books/${book.id}`}>
              <div className="cover-stage"><Cover src={book.coverUrl} title={book.title} /></div>
              <Stack gap="xs" className="book-info">
                <div>
                  <Text fw={700} size="lg" truncate="end" title={book.title}>{book.title}</Text>
                  <Text size="sm" c="dimmed" truncate="end">{book.author}</Text>
                </div>
                <BookBadges book={book} />
                <Text size="sm" mt="auto">{formatPageProgress(book.nowPage, book.totalPage, book.progressPercent)}</Text>
                <Progress value={book.progressPercent} color={book.isFinished ? "teal" : "cyan"}
                  size="sm" aria-label="독서 진행률" />
                <Rating readOnly fractions={2} value={book.rate ? book.rate / 2 : 0} />
              </Stack>
            </Link>
          ))}
        </div>
      )}
    </Stack>
  );
}
