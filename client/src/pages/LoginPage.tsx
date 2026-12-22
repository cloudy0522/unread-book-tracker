import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Paper, PasswordInput, Stack, Text, TextInput } from "@mantine/core";
import { Link } from "react-router";
import { errorMessage } from "../api/client";
import AuthCard from "../components/AuthCard";
import { useAuth } from "../context/useAuth";

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setError("");
    if (!username.trim() || !password || pending) return;
    setPending(true);
    try {
      await login({ username: username.trim(), password });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard title="로그인">
      <form onSubmit={submit} noValidate>
        <Stack>
          <TextInput label="아이디" name="username" autoComplete="username" required
            placeholder="아이디를 입력해 주세요" value={username}
            onChange={(e) => setUsername(e.currentTarget.value)}
            error={submitted && !username.trim() && "아이디를 입력해 주세요."} />
          <PasswordInput label="비밀번호" name="password" autoComplete="current-password" required
            placeholder="비밀번호를 입력해 주세요" value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            error={submitted && !password && "비밀번호를 입력해 주세요."} />
          {error && <Alert color="red">{error}</Alert>}
          <Button type="submit" loading={pending} size="md" mt={4}>로그인</Button>
        </Stack>
      </form>
      <Paper withBorder p="sm">
        <Group justify="space-between" gap="xs">
          <div>
            <Text size="sm" fw={600}>데모 계정 (강나루)</Text>
            <Text size="xs" c="dimmed">demo / demo1234</Text>
          </div>
          <Button variant="default" size="xs" disabled={pending} onClick={() => {
            setUsername("demo");
            setPassword("demo1234");
            setError("");
          }}>데모 계정 입력</Button>
        </Group>
      </Paper>
      <Text ta="center" size="sm" c="dimmed">아직 계정이 없으신가요? <Link to="/signup">회원가입</Link></Text>
    </AuthCard>
  );
}
