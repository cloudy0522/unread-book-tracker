import { createContext, useContext } from "react";
import type { authApi, Profile } from "../api/client";
import type { User } from "../types";

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (data: Parameters<typeof authApi.login>[0]) => Promise<void>;
  signup: (data: Parameters<typeof authApi.signup>[0]) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
  refreshUser: () => Promise<void>;
};

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthProvider is missing");
  return auth;
}
