import { useState } from "react";
import { Container, Stack, Title } from "@mantine/core";
import TodaysGoals from "../components/TodaysGoals";
import type { UserBook, Goal } from "../types";
import MyLibrary from "../components/MyLibrary";

// 백엔드(Express) API가 준비되면 이 파일 대신 fetch로 교체합니다.
export const mockBooks: UserBook[] = [
  {
    id: "1",
    book: {
      id: "1",
      title: "aaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      author: "aaaaaaaaaaaaaaaaaaaa",
      totalPage: 584,
    },
    isAbandoned: false,
    nowPage: 120,

    dueDate: new Date("2026-12-31"),
  },
  {
    id: "2",
    book: {
      id: "2",
      title: "asdf",
      author: "asdf",
      totalPage: 248,
    },
    isAbandoned: false,
    nowPage: 140,
    createdAt: undefined,
  },
  {
    id: "3",
    book: {
      id: "3",
      title: "ffffff",
      author: "fffff",
      totalPage: 52,
    },
    isAbandoned: false,
    nowPage: 0,

    createdAt: undefined,
  },
  {
    id: "4",
    book: {
      id: "4",
      title: "eeeee",
      author: "eeee",
      totalPage: 720,
    },
    isAbandoned: false,
    nowPage: 720,
    createdAt: undefined,
  },
];

export const mockGoals: Goal[] = [
  {
    id: "1",
    userBook: mockBooks[1],
    fromPage: 100,
    toPage: 200,
    isDone: false,
  },
];

export default function MainPage() {
  return (
    <>
      <Stack gap={40} align="center">
        <Title order={1} size="h3" py={"xl"}>
          책을 읽읍시다
        </Title>
        <Container w="100%" px="xl">
          <TodaysGoals />
          <MyLibrary userBooks={mockBooks} />
        </Container>
      </Stack>
    </>
  );
}
