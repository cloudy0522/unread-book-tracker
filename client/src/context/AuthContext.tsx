import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Button, Center, Container, Loader } from "@mantine/core";
import { Navigate, Outlet } from "react-router";
import { ApiError, authApi, errorMessage } from "../api/client";
import type { User } from "../types";
import { AuthContext, useAuth } from "./useAuth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestId = useRef(0);

  const loadUser = useCallback(() => {
    const id = ++requestId.current;
    return authApi.me()
      .then(({ user }) => { if (id === requestId.current) setUser(user); })
      .catch((err) => {
        if (id !== requestId.current) return;
        if (err instanceof ApiError && err.status === 401) setUser(null);
        else setError(errorMessage(err));
      })
      .finally(() => { if (id === requestId.current) setLoading(false); });
  }, []);

  useEffect(() => {
    void loadUser();
    function expire() { setUser(null); }
    window.addEventListener("session-expired", expire);
    return () => {
      window.removeEventListener("session-expired", expire);
    };
  }, [loadUser]);

  function refreshUser() {
    setLoading(true);
    setError("");
    return loadUser();
  }

  return (
    <AuthContext.Provider value={{
      user, loading, refreshUser,
      async login(data) { setUser((await authApi.login(data)).user); },
      async signup(data) { setUser((await authApi.signup(data)).user); },
      async logout() {
        await authApi.logout();
        setUser(null);
      },
      async updateProfile(data) {
        try {
          setUser((await authApi.updateProfile(data)).user);
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) setUser(null);
          throw err;
        }
      },
    }}>
      {error ? (
        <Container size="xs" my="xl">
          <Alert color="red" title="로그인 정보를 불러오지 못했습니다">
            {error}
            <Button display="block" mt="md" onClick={refreshUser}>다시 시도</Button>
          </Alert>
        </Container>
      ) : children}
    </AuthContext.Provider>
  );
}

function Loading() {
  return <Center mih="70vh"><Loader aria-label="불러오는 중" /></Center>;
}

export function ProtectedRoute() {
  const { loading, user } = useAuth();
  if (loading) return <Loading />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export function PublicOnlyRoute() {
  const { loading, user } = useAuth();
  if (loading) return <Loading />;
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
