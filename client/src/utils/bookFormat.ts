import type { ReadingStatus } from "../types";

export function calculateProgressPercent(nowPage: number, totalPage: number) {
  return totalPage > 0 ? Math.round((nowPage / totalPage) * 1000) / 10 : 0;
}

export function formatPageProgress(
  nowPage: number,
  totalPage: number,
  progressPercent = calculateProgressPercent(nowPage, totalPage),
) {
  return `${nowPage}쪽 / ${totalPage}쪽 (${progressPercent}%)`;
}

export function formatDDay(dDay: number) {
  return dDay > 0 ? "D-" + dDay : dDay === 0 ? "D-Day" : "D+" + Math.abs(dDay);
}

export function getDDayColor(dDay: number) {
  return dDay < 0 ? "red" : dDay <= 3 ? "orange" : "teal";
}

const statusMeta = {
  reading: { label: "읽고 있는 책", color: "orange" },
  unread: { label: "쌓아둔 책", color: "gray" },
  finished: { label: "다 읽은 책", color: "teal" },
  abandoned: { label: "포기한 책", color: "grape" },
};

export function getStatusMeta(status: ReadingStatus) {
  return statusMeta[status];
}

export function calculateDDayFromString(dueDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || dueDate.startsWith("0000")) return null;
  const due = new Date(dueDate + "T00:00:00Z");
  if (!Number.isFinite(due.getTime()) || due.toISOString().slice(0, 10) !== dueDate) return null;
  // Compare calendar days at midnight in Seoul, regardless of the browser time zone.
  const todayKst = Math.floor((Date.now() + 9 * 3_600_000) / 86_400_000);
  return due.getTime() / 86_400_000 - todayKst;
}
