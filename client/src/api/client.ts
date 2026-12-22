import type { Goal, User, UserBook } from "../types";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "요청을 처리하지 못했습니다. 다시 시도해 주세요.";
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body != null) headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch("/api" + path, { ...options, headers, credentials: "include" });
  } catch {
    throw new ApiError(0, "서버에 연결할 수 없습니다. 네트워크 연결을 확인해 주세요.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    if (response.status === 401 && path !== "/auth/login" && path !== "/auth/me") {
      window.dispatchEvent(new Event("session-expired"));
    }
    throw new ApiError(response.status, result?.message || "서버 응답을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
  }
  return result as T;
}

export type Profile = Pick<User, "name" | "gender" | "age" | "dailyCapacity">;
type Credentials = { username: string; password: string };
type Signup = Credentials & Profile & { passwordConfirm: string };
type Message = { message: string };
type UserResponse = Message & { user: User };
type BookFields = Partial<Pick<UserBook, "nowPage" | "isBorrowed" | "dueDate" | "rate" | "coverUrl">>;
type NewBook = Pick<UserBook, "title" | "author" | "totalPage"> & BookFields;
export type BookUpdate = BookFields & { isAbandoned?: boolean };
type BookResponse = Message & { data: UserBook };
type DailyGoals = { date: string; goals: Goal[] };

function json(method: "POST" | "PATCH", data: object) {
  return { method, body: JSON.stringify(data) };
}

export const authApi = {
  checkUsername: (username: string) =>
    apiRequest<Message & { available: boolean; valid: boolean }>(
      "/auth/check-username?username=" + encodeURIComponent(username),
    ),
  signup: (data: Signup) => apiRequest<UserResponse>("/auth/signup", json("POST", data)),
  login: (data: Credentials) => apiRequest<UserResponse>("/auth/login", json("POST", data)),
  logout: () => apiRequest<Message>("/auth/logout", { method: "POST" }),
  me: () => apiRequest<{ user: User }>("/auth/me"),
  updateProfile: (data: Partial<Profile>) =>
    apiRequest<UserResponse>("/auth/me", json("PATCH", data)),
};

const bookPath = (id: string) => "/books/" + encodeURIComponent(id);

export const booksApi = {
  list: () => apiRequest<{ data: UserBook[] }>("/books"),
  get: (id: string) => apiRequest<{ data: UserBook }>(bookPath(id)),
  create: (data: NewBook) => apiRequest<BookResponse>("/books", json("POST", data)),
  update: (id: string, data: BookUpdate) =>
    apiRequest<BookResponse & { newlyFinished: boolean }>(bookPath(id), json("PATCH", data)),
  remove: (id: string) => apiRequest<Message>(bookPath(id), { method: "DELETE" }),
};

export const goalsApi = {
  today: () => apiRequest<DailyGoals>("/goals/today"),
  recalculate: () => apiRequest<DailyGoals>("/goals/recalculate", { method: "POST" }),
  toggle: (id: string) =>
    apiRequest<{ goal: Goal; userBook: UserBook }>(
      "/goals/" + encodeURIComponent(id) + "/toggle",
      { method: "PATCH" },
    ),
};
