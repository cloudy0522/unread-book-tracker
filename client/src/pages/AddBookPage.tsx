import { Stack, Title, Container } from "@mantine/core";

export default function AddBookPage() {
  return (
    <Stack gap={40} align="center">
      <Title order={1} size="h3" py={"xl"}>
        책을 읽읍시다
      </Title>
      <Container w="100%" px="xl"></Container>
    </Stack>
  );
}
