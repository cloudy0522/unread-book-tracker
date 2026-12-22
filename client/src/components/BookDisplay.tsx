import { Badge, Button, Group, Image, Text } from "@mantine/core";
import { Link } from "react-router";
import defaultImage from "../assets/c.png";
import type { UserBook } from "../types";
import { formatDDay, getDDayColor, getStatusMeta } from "../utils/bookFormat";

export function BackLink() {
  return <Button component={Link} to="/" variant="subtle" color="dark" px={0} w="fit-content">← 서재로 돌아가기</Button>;
}

export function Cover({ src, title }: { src: string; title: string }) {
  return <Image src={src || defaultImage} fallbackSrc={defaultImage} className="cover"
    alt={title + " 표지"} loading="lazy" referrerPolicy="no-referrer" />;
}

export function DDayBadge({ days }: { days: number }) {
  return <Badge color={getDDayColor(days)} tt="none">{formatDDay(days)}{days < 0 && " 연체"}</Badge>;
}

export function BookBadges({ book, compact = false }: { book: UserBook; compact?: boolean }) {
  const status = getStatusMeta(book.readingStatus);
  const borrowed = book.isBorrowed && book.dueDate && book.dDay !== null;
  if (compact && !borrowed) return null;
  return (
    <Group gap={6}>
      {!compact && <Badge color={status.color} variant="light">{status.label}</Badge>}
      {borrowed && book.dDay !== null && (
        <>
          <DDayBadge days={book.dDay} />
          {!compact && <Text size="xs" c="dimmed">반납 {book.dueDate}</Text>}
        </>
      )}
    </Group>
  );
}
