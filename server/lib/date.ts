const TIME_ZONE = "Asia/Seoul";

// YYYY-MM-DD -> Date 객체 (UTC 00:00)
export function toDbDate(dateString: string): Date {
  return new Date(`${dateString}T00:00:00Z`);
}

// 두 "YYYY-MM-DD" 사이의 일수 (to가 더 늦으면 양수)
export function daysBetween(from: string, to: string): number {
  return Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / 86_400_000);
}