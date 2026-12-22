import type { ReactNode } from "react";
import { Paper, Stack, Title } from "@mantine/core";
import { Link } from "react-router";

export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="auth-page">
      <Paper withBorder p="xl" className="auth-card">
        <Stack gap="md">
          <div>
            <Link className="brand" to="/">책을 읽읍시다</Link>
            <Title order={1} size="h3" mt="xs">{title}</Title>
          </div>
          {children}
        </Stack>
      </Paper>
    </main>
  );
}
