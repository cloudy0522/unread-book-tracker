import {
  AspectRatio,
  Button,
  Card,
  Center,
  Group,
  Image,
  NativeSelect,
  Progress,
  Rating,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { Link } from "react-router";
import type { UserBook } from "../types";
import { useState } from "react";
import defaultImage from "../assets/c.png";

const readingStatusFilter = (userBook: UserBook, filter: string) => {
  if (filter === "reading")
    return userBook.nowPage > 0 && userBook.nowPage < userBook.book.totalPage;
  if (filter === "unread") return userBook.nowPage === 0;
  if (filter === "abandoned") return userBook.isAbandoned === true;
  if (filter === "finished") return userBook.nowPage === userBook.book.totalPage;
  return true;
};

export default function MyLibrary({ userBooks }: { userBooks: UserBook[] }) {
  const [filter, setFilter] = useState<string>("all"); //필터링
  const [sortKey, setSortKey] = useState<string>("dueDate"); //정렬
  const filteredBooks = userBooks.filter((book) =>
    readingStatusFilter(book, filter),
  );
  return (
    <Stack p={"xl"}>
      <Group justify="space-between" px={"sm"}>
        <Title order={3}>내 서재</Title>
        <Group gap={"sm"}>
          <NativeSelect
            value={filter}
            onChange={(event) => setFilter(event.currentTarget.value)}
            data={[
              { label: "전체", value: "all" },
              { label: "읽고 있는 책", value: "reading" },
              { label: "쌓아둔 책", value: "unread" },
              { label: "포기한 책", value: "abandoned" },
              { label: "다 읽은 책", value: "finished" },
            ]}
          />
          <Button component={Link} to={`/books/new`}>
            + 책 등록하기
          </Button>
        </Group>
      </Group>
      <div style={{ justifyContent: "center", alignContent: "center" }}>
        {userBooks.length === 0 ? (
          <Text c="dimmed" ta={"center"}>
            아직 등록된 책이 없어요.
          </Text>
        ) : filteredBooks.length === 0 ? (
          <Text c="dimmed" ta={"center"}>
            조건에 해당하는 책이 없어요.
          </Text>
        ) : (
          <SimpleGrid
            cols={{ base: 1, xs: 2, sm: 3, lg: 4, xl: 5 }}
            spacing={{ base: 10, sm: "xl" }}
            verticalSpacing={{ base: "md", sm: "xl" }}
          >
            {filteredBooks.map((book) => {
              console.log()
              return (
                <Card
                  key={book.id}
                  component={Link}
                  to={`/books/${book.id}`}
                  padding="lg"
                  withBorder
                >
                  <Card.Section>
                    {/* <AspectRatio ratio={5 / 4}>
                      {book.coverUrl ? (
                        <Image
                          h={480}
                          fit="cover"
                          src={book.coverUrl}
                          alt={`${book.title} cover`}
                          fallbackSrc={defaultImage}
                        />
                      ) : (
                        <Image src={defaultImage} />
                      )}
                    </AspectRatio> */}
                  </Card.Section>
                  <Stack gap="8" mt="xs">
                    <div>
                      <Text ta="left" fw={500} size="lg" truncate="end">
                        {book.book.title}
                      </Text>
                      <Text ta="left" c="dimmed" truncate="end">
                        {book.book.author}
                      </Text>
                    </div>
                    <Text c="dimmed">
                      {book.dueDate? `기한 ${book.dueDate.toLocaleDateString("sv-SE")}` : "\u00A0"}
                    </Text>
                    <Progress
                      size="lg"
                      color="cyan"
                      value={
                        (book.book.totalPage
                          ? book.nowPage / book.book.totalPage
                          : 0) * 100
                      }
                    />
                  </Stack>
                </Card>
              );
            })}
          </SimpleGrid>
        )}
      </div>
    </Stack>
  );
}
