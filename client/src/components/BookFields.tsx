import { Group, Rating, Stack, Switch, Text, TextInput } from "@mantine/core";
import type { UserBook } from "../types";
import { calculateDDayFromString } from "../utils/bookFormat";
import { DDayBadge } from "./BookDisplay";

type Settings = Pick<UserBook, "isBorrowed" | "dueDate" | "rate">;
type Props = {
  value: Settings;
  onChange: (settings: Settings) => void;
  submitted: boolean;
};

export default function BookFields({ value, onChange, submitted }: Props) {
  const { isBorrowed, dueDate, rate } = value;
  const days = calculateDDayFromString(dueDate ?? "");
  return (
    <Stack gap="md">
      <Switch label="빌린 책" checked={isBorrowed} onChange={(e) => {
        const checked = e.currentTarget.checked;
        onChange({ ...value, isBorrowed: checked, dueDate: checked ? dueDate : null });
      }} />
      {isBorrowed && (
        <Group align="center">
          <TextInput label="반납 날짜" type="date" required flex={1} value={dueDate ?? ""}
            onChange={(e) => onChange({ ...value, dueDate: e.currentTarget.value || null })}
            error={submitted && days === null && "빌린 책의 반납 날짜를 입력해 주세요."} />
          {days !== null && <DDayBadge days={days} />}
        </Group>
      )}
      <div>
        <Text size="sm" fw={500} mb={6}>별점</Text>
        <Group gap="sm">
          <Rating value={(rate ?? 0) / 2} size="lg" fractions={2} allowClear
            getSymbolLabel={(score) => `${score}점`}
            onChange={(score) => onChange({ ...value, rate: score ? Math.round(score * 2) : null })} />
          <Text size="sm" c="dimmed">{rate == null ? "미평가" : `${rate / 2} / 5`}</Text>
        </Group>
      </div>
    </Stack>
  );
}
