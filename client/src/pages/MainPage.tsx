import { useEffect, useState } from "react";
import { Alert, Button, Skeleton, Stack } from "@mantine/core";
import { useSearchParams } from "react-router";
import { booksApi, errorMessage, goalsApi } from "../api/client";
import AppHeader from "../components/AppHeader";
import TodaysGoals from "../components/TodaysGoals";
import MyLibrary from "../components/MyLibrary";
import type { Goal, UserBook } from "../types";

export default function MainPage() {
  const [params, setParams] = useSearchParams();
  const [books, setBooks] = useState<UserBook[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [recalculating, setRecalculating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [capacityChanged, setCapacityChanged] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([booksApi.list(), goalsApi.today()])
      .then(([library, today]) => {
        if (!active) return;
        setBooks(library.data);
        setGoals(today.goals);
      })
      .catch((err) => { if (active) setLoadError(errorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  async function recalculate() {
    setActionError("");
    setRecalculating(true);
    try {
      setGoals((await goalsApi.recalculate()).goals);
      setCapacityChanged(false);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setRecalculating(false);
    }
  }

  async function toggle(id: string) {
    setActionError("");
    setTogglingId(id);
    try {
      const { goal, userBook } = await goalsApi.toggle(id);
      setGoals((current) => current.map((item) => item.id === id ? goal : item));
      setBooks((current) => current.map((book) => book.id === userBook.id ? userBook : book));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <>
      <AppHeader onProfileUpdated={() => setCapacityChanged(true)} />
      <main className="shell dashboard">
        <Stack gap="lg">
          {loadError ? (
            <Alert color="red" title="서재를 불러올 수 없습니다">
              {loadError}
              <Button display="block" mt="sm" onClick={() => {
                setLoading(true);
                setLoadError("");
                setRetry(retry + 1);
              }}>다시 시도</Button>
            </Alert>
          ) : (
            <>
              {capacityChanged && (
                <Alert withCloseButton onClose={() => setCapacityChanged(false)}>
                  하루 목표가 변경됐어요. ‘목표 다시 계산’을 누르면 현재 읽은 쪽수부터 새 목표가 시작돼요.
                </Alert>
              )}
              {actionError && <Alert color="red" withCloseButton onClose={() => setActionError("")}>{actionError}</Alert>}
              <TodaysGoals goals={goals} loading={loading} togglingId={togglingId} recalculating={recalculating}
                onRecalculate={recalculate} onToggle={toggle} />
              {loading ? <Skeleton height={260} radius="lg" /> : (
                <MyLibrary books={books} filter={params.get("filter") ?? "all"}
                  onFilter={(filter) => setParams(filter === "all" ? {} : { filter }, { replace: true })} />
              )}
            </>
          )}
        </Stack>
      </main>
    </>
  );
}
