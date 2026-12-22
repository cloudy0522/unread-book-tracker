import { NativeSelect, NumberInput, SimpleGrid, TextInput } from "@mantine/core";
import type { Profile } from "../api/client";

type Props = {
  value: Profile;
  onChange: (profile: Profile) => void;
  submitted: boolean;
};

export default function ProfileFields({ value, onChange, submitted }: Props) {
  const update = (fields: Partial<Profile>) => onChange({ ...value, ...fields });

  return (
    <>
      <TextInput label="이름" required autoComplete="name" maxLength={50}
        placeholder="이름을 입력해 주세요" value={value.name}
        error={submitted && !value.name.trim() && "이름을 입력해 주세요."}
        onChange={(e) => update({ name: e.currentTarget.value })} />
      <SimpleGrid cols={2}>
        <NativeSelect label="성별" data={[
          { label: "선택 안 함", value: "" },
          { label: "남성", value: "male" },
          { label: "여성", value: "female" },
          { label: "기타", value: "other" },
        ]} value={value.gender ?? ""}
          onChange={(e) => update({ gender: (e.currentTarget.value || null) as Profile["gender"] })} />
        <NumberInput label="나이" placeholder="선택" min={1} max={150}
          allowDecimal={false} allowNegative={false} clampBehavior="none"
          value={value.age ?? ""} onChange={(age) => update({ age: age === "" ? null : Number(age) })}
          error={value.age !== null && (value.age < 1 || value.age > 150) && "1~150세로 입력해 주세요."} />
      </SimpleGrid>
      <NumberInput label="하루 독서 목표 쪽수" required min={1} max={2000}
        allowDecimal={false} allowNegative={false} clampBehavior="none"
        value={value.dailyCapacity || ""} onChange={(v) => update({ dailyCapacity: Number(v) })}
        error={(submitted || value.dailyCapacity > 0) && (value.dailyCapacity < 1 || value.dailyCapacity > 2000)
          && "1~2000쪽으로 입력해 주세요."} />
    </>
  );
}
