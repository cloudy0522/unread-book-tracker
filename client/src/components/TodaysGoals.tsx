import {
  Button,
  Card,
  Group,
  Stack,
  Text,
  Title,
  Progress,
  Anchor,
} from "@mantine/core";
import type { Goal } from "../types";
import { mockGoals } from "../pages/MainPage";
import { useEffect, useState } from "react";

const getGoals = async () => {
  const params = new URLSearchParams({ userId: String("1234") }); //임시
  const res = await fetch(`/goals/today?${params}`).then((res) => res.json()).then((data) => data.goals);
  return res;
};

export default function TodaysGoals() {
  // todo: 숫자가 이상할 경우(책 전체 쪽수보다 많다던가... ) 처리
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    getGoals()
      .then(setGoals)
      .catch((error) => console.error("Error:", error));
  }, []);
  
  const onToggle = (goal: Goal) => {
    //목표 완료 버튼을 눌렀을 때 서버에 반영
    fetch(`/goals/${goal.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        isDone: !goal.isDone,
      }),
    })
      .then((res) => res.json())
      .catch((error) => {
        console.error("Error:", error);
      });
  };


  const doneCount = goals.filter((g) => g.isDone).length;
  const totalPages = goals.reduce(
    (sum, goal) => sum + (goal.toPage - goal.fromPage + 1),
    0,
  );
  const readPages = goals.reduce(
    (sum, goal) => sum + (goal.userBook.nowPage - goal.fromPage + 1),
    0,
  );
  const head = (
    <Stack>
      <Group justify="space-between" px="sm">
        <Title order={2} size="h3">
          오늘의 독서 목표
        </Title>
        {goals.length > 0 && <Text size="lg">총 {totalPages} 쪽 읽기</Text>}
      </Group>
      {goals.length > 0 && (
        <Progress.Root size="50">
          <Progress.Section value={(readPages / totalPages) * 100} color="cyan">
            <Progress.Label>
              {goals.length === doneCount ? "목표 달성!" : `${readPages} 쪽`}
            </Progress.Label>
          </Progress.Section>
        </Progress.Root>
      )}
    </Stack>
  );
  return (
    <Stack component="section" gap="md" px="xl">
      {head}
      {goals.length === 0 ? (
        <Card withBorder padding="lg">
          <Text c="dimmed" ta="center">
            오늘은 목표가 없습니다. 책을 등록하고 계획을 세워 보세요.
          </Text>
        </Card>
      ) : (
        goals.map((goal) => {
          return (
            <Card key={goal.id} withBorder opacity={goal.isDone ? 0.6 : 1}>
              <Group justify="space-between" wrap="nowrap">
                <div style={{ minWidth: 0, justifyContent: "flex-start" }}>
                  <Anchor
                    href={`/books/${goal.userBook.id}`}
                    w="100%"
                    underline="never"
                    c="inherit"
                  >
                    <Group wrap="nowrap">
                      <Text fw={700} size="lg" truncate="end">
                        {goal.userBook.book.title}
                      </Text>
                      <Text
                        size="sm"
                        truncate="end"
                        style={{ flexShrink: 0, maxWidth: "40%" }}
                      >
                        / {goal.userBook.book.author}
                      </Text>
                    </Group>
                  </Anchor>
                  <Text ta="left">
                    {goal.fromPage}~{goal.toPage}쪽
                  </Text>
                </div>
                <Button
                  color={goal.isDone ? "gray" : "cyan"}
                  onClick={() => onToggle(goal)}
                  aria-pressed={goal.isDone}
                  flex="none"
                >
                  {goal.isDone ? "완료됨 " : "완료"}
                </Button>
              </Group>
            </Card>
          );
        })
      )}
    </Stack>
  );
}
