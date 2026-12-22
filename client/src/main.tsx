import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { Center, Loader, MantineProvider, createTheme } from "@mantine/core";
import "@mantine/core/styles.css";
import "./index.css";
import { AuthProvider, ProtectedRoute, PublicOnlyRoute } from "./context/AuthContext";

const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: "/login", Component: lazy(() => import("./pages/LoginPage")) },
      { path: "/signup", Component: lazy(() => import("./pages/SignupPage")) },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/", Component: lazy(() => import("./pages/MainPage")) },
      { path: "/books/new", Component: lazy(() => import("./pages/AddBookPage")) },
      { path: "/books/:id", Component: lazy(() => import("./pages/BookPage")) },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

const theme = createTheme({
  white: "#FCFCFC",
  black: "#0C0C0C",
  primaryColor: "orange",
  defaultRadius: 0,
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider theme={theme}>
      <AuthProvider>
        <Suspense fallback={<Center mih="70vh"><Loader aria-label="불러오는 중" /></Center>}>
          <RouterProvider router={router} />
        </Suspense>
      </AuthProvider>
    </MantineProvider>
  </StrictMode>,
);
