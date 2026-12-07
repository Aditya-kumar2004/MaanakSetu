import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/sonner";
import { SiteProvider } from "@/i18n/SiteProvider";
import { Route as LoginRoute } from "@/routes/login";

function createLoginTestRouter() {
  const LoginPage = LoginRoute.options.component;
  const root = createRootRoute({
    component: () => (
      <QueryClientProvider client={new QueryClient()}>
        <SiteProvider>
          <Outlet />
          <Toaster />
        </SiteProvider>
      </QueryClientProvider>
    ),
  });
  const loginRoute = createRoute({
    getParentRoute: () => root,
    path: "/login",
    component: LoginPage,
  });
  const dashRoute = createRoute({
    getParentRoute: () => root,
    path: "/dashboard/$role",
    component: () => <div>Dashboard</div>,
  });

  return createRouter({
    routeTree: root.addChildren([loginRoute, dashRoute]),
    history: createMemoryHistory({ initialEntries: ["/login"] }),
  });
}

describe("CaptchaField & 60s expiry", () => {
  const OriginalResizeObserver = globalThis.ResizeObserver;

  beforeEach(() => {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    globalThis.ResizeObserver = OriginalResizeObserver;
  });

  it("rejects mismatched captcha within 60s and accepts valid captcha", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          token: "jwt-token",
          user: { id: 6, fullName: "Aditya", role: "business" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const router = createLoginTestRouter();
    await router.load();
    const { container } = render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Valid for 60s")).toBeInTheDocument();
    });

    const displayedCode = container
      .querySelector('[aria-label^="Captcha:"]')
      .getAttribute("aria-label")
      .replace(/^Captcha:\s*/, "")
      .replace(/\s+/g, "");

    fireEvent.input(screen.getByLabelText(/Email or Mobile Number/i), {
      target: { value: "adityakuma876@gmail.com" },
    });
    fireEvent.input(screen.getByLabelText(/^Password/i), {
      target: { value: "Password1!" },
    });
    fireEvent.input(screen.getByPlaceholderText(/Enter captcha/i), {
      target: { value: "00000" },
    });

    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => {
      expect(screen.getByText(/Captcha does not match/i)).toBeInTheDocument();
    });
    expect(fetchSpy).not.toHaveBeenCalled();

    fireEvent.input(screen.getByPlaceholderText(/Enter captcha/i), {
      target: { value: displayedCode.toLowerCase() },
    });
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("expires captcha after 60s on LoginPage and requires refresh before login succeeds", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T16:30:00Z"));

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          token: "jwt-token",
          user: { id: 6, fullName: "Aditya", role: "business" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const router = createLoginTestRouter();
    await act(async () => {
      await router.load();
    });

    const { container } = render(<RouterProvider router={router} />);
    await act(async () => {
      await Promise.resolve();
    });

    const getCode = () =>
      container
        .querySelector('[aria-label^="Captcha:"]')
        .getAttribute("aria-label")
        .replace(/^Captcha:\s*/, "")
        .replace(/\s+/g, "");

    expect(screen.getByText("Valid for 60s")).toBeInTheDocument();
    const firstCode = getCode();

    fireEvent.input(screen.getByLabelText(/Email or Mobile Number/i), {
      target: { value: "adityakuma876@gmail.com" },
    });
    fireEvent.input(screen.getByLabelText(/^Password/i), {
      target: { value: "Password1!" },
    });
    fireEvent.input(screen.getByPlaceholderText(/Enter captcha/i), {
      target: { value: firstCode },
    });

    // Advance 60 seconds -> captcha expires
    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText(/Expired/i)).toBeInTheDocument();

    await act(async () => {
      fireEvent.submit(container.querySelector("form"));
      await Promise.resolve();
    });

    expect(screen.getByText(/Captcha expired/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    // Refresh captcha -> resets to 60s and clears stale input
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /New captcha/i }));
    });

    expect(screen.getByText("Valid for 60s")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter captcha/i).value).toBe("");

    const newCode = getCode();
    fireEvent.input(screen.getByPlaceholderText(/Enter captcha/i), {
      target: { value: newCode },
    });

    vi.useRealTimers();
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });
});
