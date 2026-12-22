import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Group, PasswordInput, Stack, Text, TextInput } from "@mantine/core";
import { Link } from "react-router";
import { ApiError, authApi, errorMessage, type Profile } from "../api/client";
import AuthCard from "../components/AuthCard";
import ProfileFields from "../components/ProfileFields";
import { useAuth } from "../context/useAuth";
import { validProfile } from "../utils/profile";

export default function SignupPage() {
  const { signup } = useAuth();
  const [username, setUsername] = useState("");
  const [verifiedUsername, setVerifiedUsername] = useState("");
  const [checkMessage, setCheckMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const checkVersion = useRef(0);
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [profile, setProfile] = useState<Profile>({ name: "", age: null, gender: null, dailyCapacity: 30 });
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const verified = !!verifiedUsername && verifiedUsername === username.trim();

  async function checkUsername() {
    const version = ++checkVersion.current;
    setChecking(true);
    setVerifiedUsername("");
    setCheckMessage("");
    setError("");
    try {
      const result = await authApi.checkUsername(username.trim());
      if (version !== checkVersion.current) return;
      if (result.available && result.valid) setVerifiedUsername(username.trim());
      setCheckMessage(result.message);
    } catch (err) {
      if (version === checkVersion.current) setCheckMessage(errorMessage(err));
    } finally {
      if (version === checkVersion.current) setChecking(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setError("");
    if (!verified || password.length < 6 || password !== passwordConfirm || !validProfile(profile) || pending) return;
    setPending(true);
    try {
      await signup({ ...profile, name: profile.name.trim(), username: verifiedUsername, password, passwordConfirm });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setVerifiedUsername("");
        setCheckMessage(err.message);
      } else setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthCard title="회원가입">
      <form onSubmit={submit} noValidate>
        <Stack gap="sm">
          <div>
            <Group align="end" wrap="nowrap" gap="xs">
              <TextInput flex={1} miw={0} label="아이디" required autoComplete="username" name="username"
                placeholder="영문, 숫자, 밑줄 3~30자" value={username} aria-describedby="username-check"
                onChange={(e) => {
                  checkVersion.current++;
                  setChecking(false);
                  setUsername(e.currentTarget.value);
                  setVerifiedUsername("");
                  setCheckMessage("");
                }} />
              <Button variant="light" loading={checking} disabled={pending} onClick={checkUsername}>중복 확인</Button>
            </Group>
            <Text id="username-check" role="status" size="xs" c={verified ? "teal.8" : "red.8"} mt={3}>
              {checkMessage || (submitted && !checking && "아이디 중복 확인을 해 주세요.")}
            </Text>
          </div>
          <PasswordInput label="비밀번호" required autoComplete="new-password" placeholder="6자 이상"
            value={password} onChange={(e) => setPassword(e.currentTarget.value)}
            error={(submitted || !!password) && password.length < 6 && "비밀번호는 6자 이상이어야 합니다."} />
          <PasswordInput label="비밀번호 확인" required autoComplete="new-password" placeholder="비밀번호를 다시 입력해 주세요"
            value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.currentTarget.value)}
            error={(submitted || !!passwordConfirm) && password !== passwordConfirm && "비밀번호가 일치하지 않습니다."} />
          <ProfileFields value={profile} onChange={setProfile} submitted={submitted} />
          {error && <Alert color="red">{error}</Alert>}
          <Button type="submit" loading={pending} disabled={checking} size="md" mt="sm">회원가입</Button>
        </Stack>
      </form>
      <Text ta="center" size="sm" c="dimmed">이미 계정이 있으신가요? <Link to="/login">로그인</Link></Text>
    </AuthCard>
  );
}
