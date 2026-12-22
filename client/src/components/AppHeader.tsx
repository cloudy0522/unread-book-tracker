import { useState, type FormEvent } from "react";
import { Alert, Badge, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { Link } from "react-router";
import { errorMessage, type Profile } from "../api/client";
import { useAuth } from "../context/useAuth";
import { validProfile } from "../utils/profile";
import ProfileFields from "./ProfileFields";

export default function AppHeader({ onProfileUpdated }: { onProfileUpdated?: () => void }) {
  const { user, updateProfile, logout } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!user) return null;

  async function save(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!profile || busy || !validProfile(profile)) return;
    setBusy(true);
    setError("");
    try {
      await updateProfile({ ...profile, name: profile.name.trim() });
      setProfile(null);
      if (profile.dailyCapacity !== user?.dailyCapacity) onProfileUpdated?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    if (!busy) {
      setProfile(null);
      setError("");
    }
  }

  return (
    <header className="app-header">
      <div className="shell header-content">
        <Link className="brand" to="/">책을 읽읍시다</Link>
        <Group gap="xs" className="account">
          <Text size="sm" fw={700} className="user-name" truncate="end">{user.name}님</Text>
          <Badge variant="light" size="lg">하루 목표 {user.dailyCapacity}쪽</Badge>
          <Button size="xs" variant="default" disabled={busy} onClick={() => {
            const { name, gender, age, dailyCapacity } = user;
            setSubmitted(false);
            setError("");
            setProfile({ name, gender, age, dailyCapacity });
          }}>내 정보 / 목표 설정</Button>
          <Button size="xs" color="gray" variant="subtle" loading={!profile && busy} onClick={signOut}>로그아웃</Button>
        </Group>
      </div>
      {!profile && error && <Alert color="red">{error}</Alert>}
      <Modal opened={!!profile} onClose={close} title="내 정보 / 목표 설정" centered>
        {profile && (
          <form onSubmit={save} noValidate>
            <Stack>
              <ProfileFields value={profile} onChange={setProfile} submitted={submitted} />
              {error && <Alert color="red">{error}</Alert>}
              <Group justify="flex-end">
                <Button variant="default" onClick={close} disabled={busy}>취소</Button>
                <Button type="submit" loading={busy}>저장</Button>
              </Group>
            </Stack>
          </form>
        )}
      </Modal>
    </header>
  );
}
