import { useState, type FormEvent } from "react";
import { Alert, Button, Divider, Group, NumberInput, Paper, Progress, SimpleGrid, Stack, Text, TextInput, Title } from "@mantine/core";
import { useNavigate } from "react-router";
import { booksApi, errorMessage } from "../api/client";
import AppHeader from "../components/AppHeader";
import { BackLink, Cover } from "../components/BookDisplay";
import BookFields from "../components/BookFields";
import type { UserBook } from "../types";
import { calculateDDayFromString, calculateProgressPercent, formatPageProgress } from "../utils/bookFormat";

export default function AddBookPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [total, setTotal] = useState<number | string>("");
  const [current, setCurrent] = useState<number | string>(0);
  const [cover, setCover] = useState("");
  const [settings, setSettings] = useState<Pick<UserBook, "isBorrowed" | "dueDate" | "rate">>({
    isBorrowed: false, dueDate: null, rate: null,
  });
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const totalPage = Number(total);
  const nowPage = Number(current);
  const validTotal = Number.isInteger(totalPage) && totalPage > 0 && totalPage <= 2_147_483_647;
  const validCurrent = Number.isInteger(nowPage) && nowPage >= 0 && nowPage <= totalPage;
  const coverUrl = cover.trim();
  const validCover = !coverUrl || /^(https?:\/\/|\/)/i.test(coverUrl);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitted(true);
    if (pending || !title.trim() || !author.trim() || !validTotal || !validCurrent || !validCover) return;
    if (settings.isBorrowed && calculateDDayFromString(settings.dueDate ?? "") === null) return;
    setPending(true);
    try {
      await booksApi.create({ title: title.trim(), author: author.trim(), totalPage, nowPage, coverUrl, ...settings });
      await navigate("/");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AppHeader />
      <main className="shell narrow">
        <BackLink />
        <Paper className="panel" withBorder>
          <form noValidate onSubmit={submit}>
            <Stack gap="md">
              <Title order={1} size="h2">책 등록하기</Title>
              <TextInput label="책 제목" placeholder="책 제목을 입력해 주세요" required
                value={title} onChange={(e) => setTitle(e.currentTarget.value)}
                error={submitted && !title.trim() && "책 제목을 입력해 주세요."} />
              <TextInput label="저자" placeholder="저자 이름을 입력해 주세요" required
                value={author} onChange={(e) => setAuthor(e.currentTarget.value)}
                error={submitted && !author.trim() && "저자를 입력해 주세요."} />
              <SimpleGrid cols={2}>
                <NumberInput label="전체 쪽수" min={1} max={2_147_483_647} required placeholder="예) 230"
                  allowDecimal={false} allowNegative={false} clampBehavior="none" value={total} onChange={setTotal}
                  error={(submitted || total !== "") && !validTotal && "1~2,147,483,647 사이로 입력해 주세요."} />
                <NumberInput label="현재 읽은 쪽수" min={0} max={validTotal ? totalPage : undefined}
                  allowDecimal={false} allowNegative={false} value={current} onChange={setCurrent} clampBehavior="none"
                  error={validTotal && !validCurrent && "전체 쪽수 이내로 입력해 주세요."} />
              </SimpleGrid>
              {validTotal && validCurrent && (
                <Stack gap={6}>
                  <Text size="sm">{formatPageProgress(nowPage, totalPage)}</Text>
                  <Progress aria-label="현재 진행률" value={calculateProgressPercent(nowPage, totalPage)} />
                  {nowPage === totalPage && <Text size="sm" c="teal.8">등록하면 ‘다 읽은 책’에 추가됩니다.</Text>}
                </Stack>
              )}
              <Group wrap="nowrap">
                <TextInput flex={1} miw={0} label="표지 이미지 URL" placeholder="https://" value={cover}
                  onChange={(e) => setCover(e.currentTarget.value)}
                  error={!validCover && "http://, https:// 또는 /로 시작하는 주소를 입력해 주세요."} />
                {coverUrl && validCover && <div className="thumbnail"><Cover src={coverUrl} title={title} /></div>}
              </Group>
              <Divider />
              <BookFields value={settings} onChange={setSettings} submitted={submitted} />
              {error && <Alert color="red">{error}</Alert>}
              <Button type="submit" size="md" mt="xs" loading={pending}>책 등록하기</Button>
            </Stack>
          </form>
        </Paper>
      </main>
    </>
  );
}
