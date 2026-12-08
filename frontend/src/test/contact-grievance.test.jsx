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
import { GrievancePage } from "@/components/sections/InfoSubpages";
import { Toaster } from "@/components/ui/sonner";
import { SiteProvider } from "@/i18n/SiteProvider";
import { Route as DashboardRoute } from "@/routes/dashboard.$role";

function renderWithRouter(initialPath, component) {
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
  const targetRoute = createRoute({
    getParentRoute: () => root,
    path: initialPath,
    component,
  });
  const contactRoute = createRoute({
    getParentRoute: () => root,
    path: "/contact",
    component: () => <div>Contact</div>,
  });
  const loginRoute = createRoute({
    getParentRoute: () => root,
    path: "/login",
    component: () => <div>Login</div>,
  });
  return createRouter({
    routeTree: root.addChildren([targetRoute, contactRoute, loginRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}

describe("GrievancePage OTP protection & Dashboard records tables", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("requires guest email OTP verification before submitting a grievance", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).includes("/api/grievances/send-otp")) {
        return new Response(JSON.stringify({ success: true, cooldownSeconds: 45 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (String(url).includes("/api/grievances/verify-otp")) {
        return new Response(
          JSON.stringify({
            success: true,
            verified: true,
            verificationToken: "grv_tok_1234567890abcdef",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (String(url).includes("/api/grievances")) {
        return new Response(
          JSON.stringify({
            ok: true,
            success: true,
            reference: "GRV-2026-000001",
            status: "OPEN",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const router = renderWithRouter("/info/grievance", () => <GrievancePage />);
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Your Full Name/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Your Full Name/i), {
      target: { value: "Aditya Kumar" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "guest@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByLabelText(/Certificate \/ Instrument ID/i), {
      target: { value: "MS-2026-000123" },
    });
    fireEvent.change(screen.getByLabelText(/Complaint Details/i), {
      target: { value: "Weighing scale reading is inaccurate at local shop." },
    });

    // Submitting without OTP verification is blocked on client
    fireEvent.click(screen.getByRole("button", { name: /Submit Grievance/i }));
    await waitFor(() => {
      expect(
        screen.getAllByText(/Please verify your email address with OTP/i).length,
      ).toBeGreaterThan(0);
    });
    expect(fetchSpy).not.toHaveBeenCalled();

    // Send & verify OTP
    fireEvent.click(screen.getByRole("button", { name: /Send OTP/i }));
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/6-digit OTP/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/6-digit OTP/i), {
      target: { value: "654321" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Verify OTP/i }));

    await waitFor(() => {
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Submit Grievance/i }));

    await waitFor(() => {
      expect(screen.getByText("GRV-2026-000001")).toBeInTheDocument();
    });

    const submitCall = fetchSpy.mock.calls.find(([u]) => String(u).endsWith("/api/grievances"));
    expect(submitCall).toBeTruthy();
    expect(JSON.parse(submitCall[1].body)).toMatchObject({
      fullName: "Aditya Kumar",
      email: "guest@example.com",
      emailVerificationToken: "grv_tok_1234567890abcdef",
    });
  });

  it("auto-verifies signed-in user email and skips OTP for Grievance", async () => {
    window.localStorage.setItem("maanaksetu-token", "test-jwt");
    window.localStorage.setItem(
      "maanaksetu-user",
      JSON.stringify({
        id: 6,
        fullName: "Aditya Kumar",
        email: "adityakuma876@gmail.com",
        mobile: "7050308555",
        role: "business",
      }),
    );

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          success: true,
          reference: "GRV-2026-000002",
          status: "OPEN",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );

    const router = renderWithRouter("/info/grievance", () => <GrievancePage />);
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getAllByText(/Account Verified/i).length).toBeGreaterThan(0);
    });
    expect(screen.queryByRole("button", { name: /Send OTP/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Complaint Details/i), {
      target: { value: "Inspection appointment has been pending for a week." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit Grievance/i }));

    await waitFor(() => {
      expect(screen.getByText("GRV-2026-000002")).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][1].headers.Authorization).toBe("Bearer test-jwt");
  });

  it("displays Contact Messages and Grievances tables with user info and message on Dashboard", async () => {
    window.localStorage.setItem("maanaksetu-token", "test-jwt");
    window.localStorage.setItem(
      "maanaksetu-user",
      JSON.stringify({
        id: 1,
        fullName: "Admin User",
        email: "admin@maanaksetu.in",
        role: "admin",
      }),
    );

    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).includes("/api/contact")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [
              {
                id: 5,
                reference_code: "MSC-2026-000005",
                full_name: "Adi",
                email: "adiphotos2004@gmail.com",
                mobile: "7061365953",
                subject: "Technical Support",
                message: "Need help verifying my instrument.",
                created_at: "2026-12-07T16:34:18.681Z",
                user_role: "BUSINESS",
                business_name: "Adi Traders",
                district: "Patna",
                state: "Bihar",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (String(url).includes("/api/grievances")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [
              {
                id: 1,
                reference_code: "GRV-2026-000001",
                full_name: "Aditya Kumar",
                email: "adityakuma876@gmail.com",
                mobile: "7050308555",
                certificate_id: "MS-2026-000123",
                category: "Short Weight / Faulty Instrument",
                status: "OPEN",
                verification_method: "EMAIL_OTP",
                message: "Scale showing 100g less than standard weight.",
                created_at: "2026-12-07T16:40:00.000Z",
                user_role: "BUSINESS",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const Dashboard = DashboardRoute.options.component;
    const router = renderWithRouter("/dashboard/$role", Dashboard);
    router.history.replace("/dashboard/admin");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("MSC-2026-000005")).toBeInTheDocument();
      expect(screen.getByText("Adi")).toBeInTheDocument();
      expect(screen.getByText("adiphotos2004@gmail.com")).toBeInTheDocument();
      expect(screen.getByText("Need help verifying my instrument.")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Grievances \(1\)/i }));

    await waitFor(() => {
      expect(screen.getByText("GRV-2026-000001")).toBeInTheDocument();
      expect(screen.getByText("EMAIL_OTP")).toBeInTheDocument();
      expect(screen.getByText("Scale showing 100g less than standard weight.")).toBeInTheDocument();
    });
  });

  it("requests paginated pages, search, and grievance status filters from the backend", async () => {
    window.localStorage.setItem("maanaksetu-token", "test-jwt");
    window.localStorage.setItem(
      "maanaksetu-user",
      JSON.stringify({
        id: 1,
        fullName: "Admin User",
        email: "admin@maanaksetu.in",
        role: "admin",
      }),
    );

    const requestedUrls = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      const urlStr = String(url);
      requestedUrls.push(urlStr);
      const parsed = new URL(urlStr);

      if (parsed.pathname === "/api/contact") {
        const page = Number(parsed.searchParams.get("page") || "1");
        return new Response(
          JSON.stringify({
            success: true,
            items: [
              {
                id: page,
                reference_code: page === 2 ? "MSC-2026-000021" : "MSC-2026-000001",
                full_name: page === 2 ? "Page Two User" : "Page One User",
                email: "user@example.com",
                subject: "General Inquiry",
                message: "Query details",
                created_at: "2026-12-08T07:00:00.000Z",
              },
            ],
            pagination: {
              page,
              limit: 20,
              total: 25,
              totalPages: 2,
              hasNextPage: page < 2,
              hasPrevPage: page > 1,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (parsed.pathname === "/api/grievances") {
        const statusFilter = parsed.searchParams.get("status") || "";
        const search = parsed.searchParams.get("search") || "";
        return new Response(
          JSON.stringify({
            success: true,
            items:
              statusFilter === "RESOLVED" || search === "Patna"
                ? [
                    {
                      id: 9,
                      reference_code: "GRV-2026-000009",
                      full_name: "Ravi Patna",
                      email: "ravi@example.com",
                      category: "Calibration Delay",
                      status: "RESOLVED",
                      verification_method: "ACCOUNT",
                      message: "Patna test centre update.",
                      created_at: "2026-12-08T07:05:00.000Z",
                    },
                  ]
                : [],
            pagination: {
              page: 1,
              limit: 20,
              total: statusFilter === "RESOLVED" || search === "Patna" ? 1 : 0,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response("{}", { status: 404 });
    });

    const Dashboard = DashboardRoute.options.component;
    const router = renderWithRouter("/dashboard/$role", Dashboard);
    router.history.replace("/dashboard/admin");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("MSC-2026-000001")).toBeInTheDocument();
      expect(screen.getByText("Showing 1-20 of 25")).toBeInTheDocument();
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Next/i }));

    await waitFor(() => {
      expect(screen.getByText("MSC-2026-000021")).toBeInTheDocument();
      expect(screen.getByText("Showing 21-25 of 25")).toBeInTheDocument();
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    });
    expect(requestedUrls.some((u) => u.includes("/api/contact?page=2&limit=20"))).toBe(true);

    // Switch to Grievances and apply status + search filter
    fireEvent.click(screen.getByRole("button", { name: /Grievances \(0\)/i }));
    fireEvent.change(screen.getByLabelText(/^Status$/i), { target: { value: "RESOLVED" } });

    await waitFor(() => {
      expect(screen.getByText("GRV-2026-000009")).toBeInTheDocument();
    });
    expect(
      requestedUrls.some((u) => u.includes("/api/grievances?page=1&limit=20&status=RESOLVED")),
    ).toBe(true);

    fireEvent.change(screen.getByLabelText(/Search records/i), { target: { value: "Patna" } });
    fireEvent.click(screen.getByRole("button", { name: /^Search$/i }));

    await waitFor(() => {
      expect(
        requestedUrls.some((u) =>
          u.includes("/api/grievances?page=1&limit=20&search=Patna&status=RESOLVED"),
        ),
      ).toBe(true);
    });
  });
});
