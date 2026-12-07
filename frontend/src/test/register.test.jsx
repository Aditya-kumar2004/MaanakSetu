import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/sonner";
import { SiteProvider } from "@/i18n/SiteProvider";
import { Route as RegisterRoute } from "@/routes/register";

function createTestRouter(initialPath = "/register") {
  const RegisterPage = RegisterRoute.options.component;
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

  const registerRoute = createRoute({
    getParentRoute: () => root,
    path: "/register",
    component: RegisterPage,
  });

  const infoRoute = createRoute({
    getParentRoute: () => root,
    path: "/info/$page",
    component: () => <div>Info Page</div>,
  });

  const loginRoute = createRoute({
    getParentRoute: () => root,
    path: "/login",
    component: () => <div>Login Page</div>,
  });

  return createRouter({
    routeTree: root.addChildren([registerRoute, infoRoute, loginRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}

describe("RegisterPage legal modal & draft persistence", () => {
  const OriginalResizeObserver = globalThis.ResizeObserver;

  beforeEach(() => {
    window.sessionStorage.clear();
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    globalThis.ResizeObserver = OriginalResizeObserver;
  });

  it("opens Terms & Conditions and Privacy Policy in a modal without losing form fields, password, or verified email", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).includes("/api/auth/send-email-otp")) {
        return new Response(JSON.stringify({ success: true, cooldownSeconds: 45 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (String(url).includes("/api/auth/verify-email-otp")) {
        return new Response(
          JSON.stringify({
            success: true,
            verified: true,
            verificationToken: "tok_1234567890abcdef",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const router = createTestRouter();
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    });

    fireEvent.input(screen.getByLabelText(/Full Name/i), { target: { value: "Aditya Kumar" } });
    fireEvent.input(screen.getByLabelText(/Email Address/i), {
      target: { value: "adityakuma876@gmail.com" },
    });
    fireEvent.input(screen.getByLabelText(/Mobile Number/i), { target: { value: "9876543210" } });
    fireEvent.input(screen.getByLabelText(/^Create Password/i), {
      target: { value: "Abcdef1!" },
    });
    fireEvent.input(screen.getByLabelText(/^Confirm Password/i), {
      target: { value: "Abcdef1!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Send OTP/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Email OTP Verification/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/6-digit OTP/i), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Verify OTP/i }));

    await waitFor(() => {
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });

    // Click Terms and Conditions -> opens modal on same page instead of navigating away
    fireEvent.click(screen.getByRole("button", { name: /Terms and Conditions/i }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(/Terms and Conditions/i, { selector: "h2" })).toBeInTheDocument();
    });
    expect(router.state.location.pathname).toBe("/register");
    const fullPageLink = screen.getByRole("link", { name: /Open full page/i });
    expect(fullPageLink).toHaveAttribute("href", "/info/terms");
    expect(fullPageLink).toHaveAttribute("target", "_blank");

    fireEvent.click(screen.getAllByRole("button", { name: /^Close$/i })[1]);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Click Privacy Policy -> opens modal on same page and closes with Escape
    fireEvent.click(screen.getByRole("button", { name: /Privacy Policy/i }));
    await waitFor(() => {
      expect(screen.getByText(/Privacy Policy/i, { selector: "h2" })).toBeInTheDocument();
    });
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(screen.getByLabelText(/Full Name/i).value).toBe("Aditya Kumar");
    expect(screen.getByLabelText(/Email Address/i).value).toBe("adityakuma876@gmail.com");
    expect(screen.getByLabelText(/Mobile Number/i).value).toBe("9876543210");
    expect(screen.getByLabelText(/^Create Password/i).value).toBe("Abcdef1!");
    expect(screen.getByLabelText(/^Confirm Password/i).value).toBe("Abcdef1!");
    expect(screen.getByText("Verified")).toBeInTheDocument();
  });

  it("restores filled details and verified email state after navigating away and coming back", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).includes("/api/auth/send-email-otp")) {
        return new Response(JSON.stringify({ success: true, cooldownSeconds: 45 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (String(url).includes("/api/auth/verify-email-otp")) {
        return new Response(
          JSON.stringify({
            success: true,
            verified: true,
            verificationToken: "tok_1234567890abcdef",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const router1 = createTestRouter();
    await router1.load();
    const { unmount } = render(<RouterProvider router={router1} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    });

    fireEvent.input(screen.getByLabelText(/Full Name/i), { target: { value: "Aditya Kumar" } });
    fireEvent.input(screen.getByLabelText(/Email Address/i), {
      target: { value: "adityakuma876@gmail.com" },
    });
    fireEvent.input(screen.getByLabelText(/Mobile Number/i), { target: { value: "9876543210" } });

    fireEvent.click(screen.getByRole("button", { name: /Send OTP/i }));
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/6-digit OTP/i)).toBeInTheDocument();
    });
    fireEvent.change(screen.getByPlaceholderText(/6-digit OTP/i), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Verify OTP/i }));
    await waitFor(() => {
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });

    // Simulate navigating away (unmounting RegisterPage) and coming back
    unmount();
    const router2 = createTestRouter();
    await router2.load();
    render(<RouterProvider router={router2} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i).value).toBe("Aditya Kumar");
      expect(screen.getByLabelText(/Email Address/i).value).toBe("adityakuma876@gmail.com");
      expect(screen.getByLabelText(/Mobile Number/i).value).toBe("9876543210");
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });
  });
});
