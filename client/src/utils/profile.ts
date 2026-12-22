import type { Profile } from "../api/client";

export function validProfile({ name, age, dailyCapacity }: Profile) {
  return Boolean(name.trim()) && (age === null || (age >= 1 && age <= 150))
    && dailyCapacity >= 1 && dailyCapacity <= 2000;
}
