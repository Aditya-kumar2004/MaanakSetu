import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Header } from "@/components/layout/Header";
import { Toaster } from "@/components/ui/sonner";
import { SiteProvider } from "@/i18n/SiteProvider";

function renderHeaderApp(initialPath = "/dashboard/business") {
  const root = createRootRoute({
    component: () => (
      <SiteProvider>
        <Header />
        <Outlet />
        <Toaster />
      </SiteProvider>
    ),
  });

  const homeRoute = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => <div>Home Mock</div>,
  });

  const loginRoute = createRoute({
    getParentRoute: () => root,
    path: "/login",
    component: () => <div>Login Page Mock</div>,
  });

  const registerRoute = createRoute({
    getParentRoute: () => root,
    path: "/register",
    component: () => <div>Register Page Mock</div>,
  });

  const dashboardRoute = createRoute({
    getParentRoute: () => root,
    path: "/dashboard/$role",
    component: () => <div>Business Dashboard Mock</div>,
  });

  const infoRoute = createRoute({
    getParentRoute: () => root,
    path: "/info/$page",
    component: () => <div>Info Page Mock</div>,
  });

  const contactRoute = createRoute({
    getParentRoute: () => root,
    path: "/contact",
    component: () => <div>Contact Page Mock</div>,
  });

  const routeTree = root.addChildren([
    homeRoute,
    loginRoute,
    registerRoute,
    dashboardRoute,
    infoRoute,
    contactRoute,
  ]);

  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}

describe("Header auth state switching", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("shows Register and Login when signed out", async () => {
    const router = renderHeaderApp("/");
    await router.load();
    render(<RouterProvider router={router} />);

    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });

  it("hides Register and Login, shows Dashboard and Logout when signed in, and logs out cleanly", async () => {
    window.localStorage.setItem("maanaksetu-token", "business-jwt-token");
    window.localStorage.setItem(
      "maanaksetu-user",
      JSON.stringify({ id: 5, fullName: "Aditya Kumar", role: "business" }),
    );

    const router = renderHeaderApp("/dashboard/business");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    });

    expect(screen.queryByRole("link", { name: "Register" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    await waitFor(() => {
      expect(window.localStorage.getItem("maanaksetu-token")).toBeNull();
      expect(window.localStorage.getItem("maanaksetu-user")).toBeNull();
      expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
      expect(screen.getByText("Login Page Mock")).toBeInTheDocument();
    });
  });
});
