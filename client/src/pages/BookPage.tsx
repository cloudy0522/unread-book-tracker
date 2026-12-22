import { useEffect, useState, type FormEvent } from "react";
import {
  Alert, Button, Divider, Group, Modal, NumberInput, Paper, Progress, Skeleton,
  Slider, Stack, Text, Title,
} from "@mantine/core";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, booksApi, errorMessage, type BookUpdate } from "../api/client";
import AppHeader from "../components/AppHeader";
import { BackLink, BookBadges, Cover } from "../components/BookDisplay";
import BookFields from "../components/BookFields";
import type { UserBook } from "../types";
import { calculateDDayFromString, calculateProgressPercent, formatPageProgress } from "../utils/bookFormat";

export default function BookPage() {
  const { id = "" } = useParams();
  return (
    <>
      <AppHeader />
      <main className="shell narrow">
        <BackLink />
        <BookLoader key={id} id={id} />
      </main>
    </>
  );
}

function BookLoader({ id }: { id: string }) {
  const [book, setBook] = useState<UserBook | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    booksApi.get(id).then(({ data }) => {
      if (active) setBook(data);
    }).catch((err) => {
      if (!active) return;
      setError(err instanceof ApiError && err.status === 404
        ? "서재에서 이 책을 찾을 수 없어요. 삭제되었거나 주소가 잘못되었을 수 있어요."
        : errorMessage(err));
    });
    return () => { active = false; };
  }, [id, retry]);

  if (error) return (
    <Alert color="red" title="책 정보를 불러올 수 없습니다">
      {error}
      <Button display="block" mt="sm" variant="default" onClick={() => {
        setError("");
        setRetry(retry + 1);
      }}>다시 시도</Button>
    </Alert>
  );
  return book ? <BookEditor initial={book} /> : <Skeleton height={350} radius="lg" />;
}

type Action = "progress" | "settings" | "abandon" | "delete";

function BookEditor({ initial }: { initial: UserBook }) {
  const navigate = useNavigate();
  const [book, setBook] = useState(initial);
  const [current, setCurrent] = useState<number | string>(initial.nowPage);
  const [settings, setSettings] = useState({
    isBorrowed: initial.isBorrowed, dueDate: initial.dueDate, rate: initial.rate,
  });
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [feedback, setFeedback] = useState<{ action: Action; message: string; error: boolean } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const { totalPage } = book;
  const nowPage = Math.max(0, Math.min(Number(current) || 0, totalPage));
  const percent = calculateProgressPercent(nowPage, totalPage);
  const invalid = current === "" || Number(current) !== nowPage || !Number.isInteger(nowPage);

  async function save(action: Exclude<Action, "delete">, data: BookUpdate) {
    if (busy) return;
    setBusy(action);
    setFeedback(null);
    try {
      const result = await booksApi.update(book.id, data);
      setBook(result.data);
      if (action === "progress") {
        setCurrent(result.data.nowPage);
        setCelebrate(result.newlyFinished);
      }
      if (!result.newlyFinished) {
        const message = action === "abandon"
          ? (result.data.isAbandoned ? "포기한 책으로 이동했습니다." : "다시 읽기를 시작했습니다.")
          : action === "settings" ? "책 정보를 저장했습니다." : "진행도를 저장했습니다.";
        setFeedback({ action, message, error: false });
      }
    } catch (err) {
      setFeedback({ action, message: errorMessage(err), error: true });
    } finally {
      setBusy(null);
    }
  }

  function saveSettings(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (settings.isBorrowed && calculateDDayFromString(settings.dueDate ?? "") === null) return;
    void save("settings", settings);
  }

  async function remove() {
    setBusy("delete");
    setFeedback(null);
    try {
      await booksApi.remove(book.id);
      await navigate("/", { replace: true });
    } catch (err) {
      setFeedback({ action: "delete", message: errorMessage(err), error: true });
    } finally {
      setBusy(null);
    }
  }

  function notice(action: Action) {
    if (feedback?.action !== action) return null;
    return <Alert color={feedback.error ? "red" : "teal"} withCloseButton
      onClose={() => setFeedback(null)}>{feedback.message}</Alert>;
  }

  return (
    <Stack gap="lg">
      <Paper withBorder className="panel overview">
        <Cover src={book.coverUrl} title={book.title} />
        <Stack gap="xs" miw={0}>
          <BookBadges book={book} />
          <Title order={1} size="h2" className="break">{book.title}</Title>
          <Text c="dimmed" className="break">{book.author}</Text>
          <Text size="sm" c="dimmed">마지막 독서 · {book.lastReadAt
            ? new Date(book.lastReadAt).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul" })
            : "아직 기록이 없어요"}</Text>
        </Stack>
      </Paper>
      <Paper withBorder className="panel">
        <Stack gap="lg">
          <Title order={2} size="h3">독서 진행도 기록</Title>
          <div>
            <Text fw={700} size="xl" mb="sm" aria-live="polite">
              {formatPageProgress(nowPage, totalPage, percent)}
            </Text>
            <Progress size="lg" value={percent} aria-label="독서 진행률" />
          </div>
          <fieldset disabled={!!busy}>
            <Stack gap="md">
              <Group wrap="nowrap" align="center">
                <NumberInput aria-label="현재 읽은 쪽수" w={125} min={0} max={totalPage}
                  value={current} allowDecimal={false} allowNegative={false} onChange={setCurrent}
                  clampBehavior="none" error={invalid} />
                <Slider flex={1} mx="xs" min={0} max={totalPage} value={nowPage} disabled={!!busy}
                  onChange={setCurrent} thumbLabel="현재 읽은 쪽수" label={(value) => value + "쪽"} />
              </Group>
              {invalid && <Text size="sm" c="red.8">0~{totalPage}쪽 사이로 입력해 주세요.</Text>}
              <Group gap="xs">
                {[10, 30, 50].map((step) => (
                  <Button variant="default" key={step}
                    onClick={() => setCurrent(Math.min(totalPage, nowPage + step))}>+{step}쪽</Button>
                ))}
                <Button variant="light" onClick={() => setCurrent(totalPage)}>완독 ({totalPage}쪽)</Button>
              </Group>
              <Button loading={busy === "progress"} disabled={invalid || nowPage === book.nowPage}
                onClick={() => save("progress", { nowPage })}>진행도 저장</Button>
            </Stack>
          </fieldset>
          {notice("progress")}
          {celebrate && (
            <Alert color="green" title="완독을 축하합니다!" withCloseButton onClose={() => setCelebrate(false)}>
              이 책이 '다 읽은 책'으로 이동되었습니다.
              <Button component={Link} to="/?filter=finished" display="flex" w="fit-content"
                color="green" size="xs" mt="sm">다 읽은 책 보기</Button>
            </Alert>
          )}
        </Stack>
      </Paper>
      <Paper withBorder className="panel">
        <Stack gap="lg">
          <Title order={2} size="h3">책 정보 / 대출 / 평가 설정</Title>
          <form noValidate onSubmit={saveSettings}>
            <fieldset disabled={!!busy}>
              <Stack>
                <BookFields value={settings} onChange={setSettings} submitted={submitted} />
                <Button type="submit" loading={busy === "settings"}>정보 저장</Button>
              </Stack>
            </fieldset>
          </form>
          {notice("settings")}
          <Divider />
          <Group justify="space-between">
            {!book.isFinished && (
              <Button variant="default" disabled={!!busy} loading={busy === "abandon"}
                onClick={() => save("abandon", { isAbandoned: !book.isAbandoned })}>
                {book.isAbandoned ? "다시 읽기" : "읽기 포기"}
              </Button>
            )}
            <Button variant="subtle" color="red" disabled={!!busy} onClick={() => {
              setFeedback(null);
              setConfirming(true);
            }}>책 삭제</Button>
          </Group>
          {notice("abandon")}
        </Stack>
      </Paper>
      <Modal opened={confirming} onClose={() => { if (!busy) setConfirming(false); }} centered title="책 삭제">
        <Stack>
          <Text className="break">‘{book.title}’을 서재에서 삭제할까요? 이 책의 독서 기록은 복구할 수 없어요.</Text>
          {notice("delete")}
          <Group justify="flex-end">
            <Button variant="default" disabled={!!busy} onClick={() => setConfirming(false)}>취소</Button>
            <Button color="red" loading={busy === "delete"} onClick={remove}>삭제</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
