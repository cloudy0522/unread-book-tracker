import { Button, Group, Paper, Progress, Skeleton, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import type { Goal } from "../types";
import { formatPageProgress } from "../utils/bookFormat";
import { BookBadges } from "./BookDisplay";

type Props = {
  goals: Goal[];
  loading: boolean;
  togglingId: string | null;
  recalculating: boolean;
  onToggle: (id: string) => void;
  onRecalculate: () => void;
};

export default function TodaysGoals({ goals, loading, togglingId, recalculating, onToggle, onRecalculate }: Props) {
  let total = 0;
  let read = 0;
  for (const goal of goals) {
    const pages = Math.max(0, goal.toPage - goal.fromPage);
    if (!Number.isFinite(pages)) continue;
    const progress = goal.book.nowPage - goal.fromPage;
    total += pages;
    read += goal.isDone ? pages : Math.min(pages, Math.max(0, progress || 0));
  }
  const percent = total > 0 ? Math.min(100, (read / total) * 100) : 0;
  if (loading) return <Skeleton height={180} />;

  return (
    <Paper component="section" className="goals" p="lg" withBorder>
      <div className="goal-summary">
        <Stack gap="sm" flex={1}>
          <Group justify="space-between" gap="xs">
            <Title order={2} size="h3">오늘의 독서 목표</Title>
            <Button variant="default" size="xs" onClick={onRecalculate}
              loading={recalculating} disabled={!!togglingId}>목표 다시 계산</Button>
          </Group>
          <Group justify="space-between" align="baseline">
            <Text size="sm"><strong>{read}쪽</strong> / 총 {total}쪽</Text>
            <Text size="sm" fw={600}>{total > 0 && read === total ? "목표 달성!" : Math.floor(percent) + "%"}</Text>
          </Group>
          <Progress value={percent} size="lg" aria-label="오늘의 목표 진행률" />
        </Stack>
      </div>
      <Stack gap="xs">
        {goals.length === 0 && <Text size="sm" c="dimmed">오늘은 목표가 없어요. 읽을 책을 등록하고 목표를 다시 계산해 보세요.</Text>}
        {goals.map(({ id, book, fromPage, toPage, isDone }) => (
          <Paper key={id} className="goal-card" withBorder>
            <Link to={`/books/${book.id}`} className="goal-link">
              <div>
                <Group gap="xs">
                  <Text fw={700} className="break">{book.title}</Text>
                  <Text c="dimmed" size="sm" className="break">{book.author}</Text>
                  <BookBadges book={book} compact />
                </Group>
                <Text size="sm" c="dimmed" mt={4}>{formatPageProgress(book.nowPage, book.totalPage, book.progressPercent)}</Text>
              </div>
              <Text size="sm" fw={700}>{fromPage}~{toPage}쪽</Text>
            </Link>
            <Button variant={isDone ? "light" : "filled"} color={isDone ? "gray" : "orange"}
              loading={togglingId === id} disabled={recalculating || (!!togglingId && togglingId !== id)}
              onClick={() => onToggle(id)} aria-pressed={isDone}>{isDone ? "완료됨" : "완료"}</Button>
          </Paper>
        ))}
      </Stack>
    </Paper>
  );
}
