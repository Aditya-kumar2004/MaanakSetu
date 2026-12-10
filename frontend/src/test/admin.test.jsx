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
import { BusinessesView } from "@/components/admin/BusinessesView";
import { ContactsAdminView } from "@/components/admin/ContactsAdminView";
import { UsersView } from "@/components/admin/UsersView";
import { Toaster } from "@/components/ui/sonner";
import { SiteProvider } from "@/i18n/SiteProvider";
import { Route as AdminLayoutRoute } from "@/routes/admin";
import { Route as AdminIndexRoute } from "@/routes/admin/index";
import { Route as AdminProfileRoute } from "@/routes/admin/profile";

function renderAdminMemoryApp(initialPath = "/admin") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const root = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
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
    component: () => <div>Login Page Mock</div>,
  });

  const adminLayout = createRoute({
    getParentRoute: () => root,
    path: "/admin",
    component: AdminLayoutRoute.options.component,
  });

  const adminIndex = createRoute({
    getParentRoute: () => adminLayout,
    path: "/",
    component: AdminIndexRoute.options.component,
  });

  const adminProfile = createRoute({
    getParentRoute: () => adminLayout,
    path: "/profile",
    component: AdminProfileRoute.options.component,
  });

  const routeTree = root.addChildren([
    loginRoute,
    adminLayout.addChildren([adminIndex, adminProfile]),
  ]);

  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  });
}

function renderUsersTableStandalone() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SiteProvider>
        <UsersView currentUserId={1} />
        <Toaster />
      </SiteProvider>
    </QueryClientProvider>,
  );
}

function renderBusinessesStandalone() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SiteProvider>
        <BusinessesView />
        <Toaster />
      </SiteProvider>
    </QueryClientProvider>,
  );
}

function renderContactsStandalone() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SiteProvider>
        <ContactsAdminView />
        <Toaster />
      </SiteProvider>
    </QueryClientProvider>,
  );
}

describe("Admin Guard & Admin Users Table", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("redirects unauthenticated visitors on /admin to /login", async () => {
    const router = renderAdminMemoryApp("/admin");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Login Page Mock")).toBeInTheDocument();
    });
  });

  it("clears session and redirects to /login on 401 from GET /api/auth/me", async () => {
    window.localStorage.setItem("maanaksetu-token", "expired-jwt");
    window.localStorage.setItem(
      "maanaksetu-user",
      JSON.stringify({ id: 1, fullName: "Admin", role: "admin" }),
    );

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: false, message: "Invalid or expired token." }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const router = renderAdminMemoryApp("/admin");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Login Page Mock")).toBeInTheDocument();
    });
    expect(window.localStorage.getItem("maanaksetu-token")).toBeNull();
    expect(window.localStorage.getItem("maanaksetu-user")).toBeNull();
  });

  it("redirects non-admin roles away from /admin to /login", async () => {
    window.localStorage.setItem("maanaksetu-token", "officer-jwt");
    window.localStorage.setItem(
      "maanaksetu-user",
      JSON.stringify({ id: 2, fullName: "Officer", role: "officer" }),
    );

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          user: { id: 2, fullName: "Officer", email: "off@example.com", role: "officer" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const router = renderAdminMemoryApp("/admin");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Login Page Mock")).toBeInTheDocument();
    });
  });

  it("forces admins with mustChangePassword=true to /admin/profile", async () => {
    window.localStorage.setItem("maanaksetu-token", "admin-jwt");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          user: {
            id: 1,
            fullName: "First Admin",
            email: "admin@maanaksetu.example",
            mobile: "9000000001",
            role: "admin",
            accountStatus: "ACTIVE",
            mustChangePassword: true,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const router = renderAdminMemoryApp("/admin");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Password Change Required")).toBeInTheDocument();
      expect(screen.getByLabelText("Current Password")).toBeInTheDocument();
    });
  });

  it("renders Users table, creates staff account, and suspends a user with reason", async () => {
    window.localStorage.setItem("maanaksetu-token", "admin-jwt");

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init = {}) => {
      const u = String(url);
      if (u.includes("/api/admin/users/2/status") && init.method === "PATCH") {
        return new Response(
          JSON.stringify({
            success: true,
            message: "Account status updated to SUSPENDED.",
            user: { id: 2, accountStatus: "SUSPENDED" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.includes("/api/admin/users") && init.method === "POST") {
        return new Response(
          JSON.stringify({
            success: true,
            message: "OFFICER account created and temporary credentials emailed.",
            user: { id: 9, fullName: "Rohan Sharma", role: "OFFICER" },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.includes("/api/admin/test-centres")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [],
            pagination: { page: 1, limit: 100, total: 0, totalPages: 1 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.includes("/api/admin/users")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [
              {
                id: 2,
                fullName: "Officer Rajesh",
                email: "rajesh@maanaksetu.example",
                mobile: "9810000101",
                role: "OFFICER",
                accountStatus: "ACTIVE",
                emailVerified: true,
                staffProfile: { employeeId: "LMO-101", department: "Enforcement" },
              },
              {
                id: 3,
                fullName: "Unverified Trader",
                email: "pending@maanaksetu.example",
                mobile: "9810000202",
                role: "BUSINESS",
                accountStatus: "PENDING",
                emailVerified: false,
                business: { businessName: "Pending Weighbridge" },
              },
            ],
            districts: ["Delhi"],
            summary: {
              roles: {
                BUSINESS: { total: 10, active: 9, thisMonth: 2, lastMonth: 1 },
                OFFICER: { total: 4, active: 4, thisMonth: 1, lastMonth: 0 },
                GATC: { total: 2, active: 2, thisMonth: 0, lastMonth: 0 },
                ADMIN: { total: 1, active: 1, thisMonth: 0, lastMonth: 0 },
                CONTROLLER: { total: 1, active: 1, thisMonth: 0, lastMonth: 0 },
              },
            },
            pagination: {
              page: 1,
              limit: 10,
              total: 2,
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

    renderUsersTableStandalone();

    await waitFor(() => {
      expect(screen.getByText("Officer Rajesh")).toBeInTheDocument();
      expect(screen.getByText("Unverified Trader")).toBeInTheDocument();
      expect(screen.getByText("Business Users")).toBeInTheDocument();
      expect(screen.getByText("Showing 1-2 of 2")).toBeInTheDocument();
      expect(screen.getAllByLabelText("Verified User")).toHaveLength(1);
    });

    // Open More actions popover -> click Suspend -> submit reason
    fireEvent.click(screen.getByRole("button", { name: /More actions for Officer Rajesh/i }));
    fireEvent.click(screen.getByRole("button", { name: /Suspend/i }));
    fireEvent.change(screen.getByLabelText(/Reason/i), {
      target: { value: "Temporary leave of absence" },
    });
    const submitBtns = screen.getAllByRole("button", { name: /^Suspend$/i });
    fireEvent.click(submitBtns[submitBtns.length - 1]);

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(
          ([reqUrl, opts]) =>
            String(reqUrl).includes("/api/admin/users/2/status") && opts?.method === "PATCH",
        ),
      ).toBe(true);
    });

    // Open Create Staff Account modal & submit
    fireEvent.click(screen.getByRole("button", { name: /Create Staff Account/i }));
    expect(screen.getByText("Identity & Official Contact")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Regional enforcement officer access for inspections and grievance follow-up.",
      ),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Full Name/i), { target: { value: "Rohan Sharma" } });
    fireEvent.change(screen.getByLabelText(/^Official Email/i), {
      target: { value: "rohan.lmo@maanaksetu.example" },
    });
    fireEvent.change(screen.getByLabelText(/^Mobile Number/i), { target: { value: "9899001122" } });
    fireEvent.change(screen.getByLabelText(/^Employee ID/i), { target: { value: "LMO-2026-99" } });
    fireEvent.change(screen.getByLabelText(/^Designation/i), { target: { value: "Inspector" } });
    fireEvent.change(screen.getByLabelText(/^State/i), { target: { value: "Maharashtra" } });
    fireEvent.change(screen.getByLabelText(/^District/i), { target: { value: "Pune" } });

    fireEvent.click(screen.getByRole("button", { name: /^Create$/i }));

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(
          ([reqUrl, opts]) =>
            String(reqUrl).endsWith("/api/admin/users") && opts?.method === "POST",
        ),
      ).toBe(true);
    });
  });

  it("renders Businesses KPI cards, table, and registers a new business entity", async () => {
    window.localStorage.setItem("maanaksetu-token", "admin-jwt");

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init = {}) => {
      const u = String(url);
      if (u.includes("/api/admin/businesses") && init.method === "POST") {
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Business "Precision Scales Co." registered.',
            business: { id: 12, businessName: "Precision Scales Co.", ownerStatus: "ACTIVE" },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.includes("/api/admin/businesses")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [
              {
                id: 5,
                userId: 22,
                businessName: "XYZ Weighing Solutions",
                businessType: "Manufacturer",
                registrationNumber: "LM-2026-01457",
                state: "Delhi",
                district: "New Delhi",
                pincode: "110020",
                ownerName: "Vikram Verma",
                ownerEmail: "contact@xyzweighing.in",
                ownerMobile: "9876543210",
                ownerStatus: "ACTIVE",
                createdAt: "2026-11-15T10:00:00Z",
              },
            ],
            states: ["Delhi"],
            districts: ["New Delhi"],
            summary: {
              total: 12,
              thisMonth: 3,
              lastMonth: 2,
              active: 10,
              activeThisMonth: 2,
              pending: 1,
              pendingThisMonth: 1,
              suspended: 1,
              suspendedThisMonth: 0,
            },
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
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

    renderBusinessesStandalone();

    await waitFor(() => {
      expect(screen.getByText("Businesses Management")).toBeInTheDocument();
      expect(screen.getByText("XYZ Weighing Solutions")).toBeInTheDocument();
      expect(screen.getByText("Pending Verification")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Add Business/i }));
    fireEvent.change(screen.getByLabelText(/^Owner Full Name/i), {
      target: { value: "Neha Kulkarni" },
    });
    fireEvent.change(screen.getByLabelText(/^Owner Email/i), {
      target: { value: "neha@precision.in" },
    });
    fireEvent.change(screen.getByLabelText(/^Owner Mobile Number/i), {
      target: { value: "9876500112" },
    });
    fireEvent.change(screen.getByLabelText(/^Business Name/i), {
      target: { value: "Precision Scales Co." },
    });
    fireEvent.change(screen.getByLabelText(/^PIN Code/i), { target: { value: "411001" } });
    fireEvent.change(screen.getByLabelText(/^State \/ UT/i), { target: { value: "Maharashtra" } });
    fireEvent.change(screen.getByLabelText(/^District/i, { selector: "input" }), {
      target: { value: "Pune" },
    });
    fireEvent.change(screen.getByLabelText(/^Registered Address/i), {
      target: { value: "Plot 14, Bhosari MIDC, Pune" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^Create$/i }));

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(
          ([reqUrl, opts]) =>
            String(reqUrl).endsWith("/api/admin/businesses") && opts?.method === "POST",
        ),
      ).toBe(true);
    });
  });

  it("lets Admin view a contact enquiry and send an official email reply from the drawer", async () => {
    window.localStorage.setItem("maanaksetu-token", "admin-jwt");
    let replied = false;
    const savedReplies = [];

    const sampleContact = {
      id: 1,
      reference_code: "MSC-2026-000005",
      full_name: "Adi",
      email: "adiphotos2004@gmail.com",
      mobile: "7061365953",
      subject: "Officer (LMO) & Test Centre (GATC)",
      message: "Hello i have an issue can u fixx my issue",
      user_role: "BUSINESS",
      reply_count: 0,
      created_at: "2026-12-07T16:34:00Z",
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options = {}) => {
      const u = String(url);
      if (u.includes("/api/contact") && (!options.method || options.method === "GET")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [{ ...sampleContact, reply_count: replied ? 1 : 0 }],
            summary: {
              total: 1,
              pending: replied ? 0 : 1,
              replied: replied ? 1 : 0,
            },
            subjects: ["Officer (LMO) & Test Centre (GATC)"],
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (
        u.endsWith("/api/admin/contact-messages/1") &&
        (!options.method || options.method === "GET")
      ) {
        return new Response(
          JSON.stringify({
            success: true,
            contactMessage: sampleContact,
            replies: savedReplies,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.endsWith("/api/admin/contact-messages/1/reply") && options.method === "POST") {
        const body = JSON.parse(options.body);
        replied = true;
        const replyRecord = {
          id: 10,
          contact_message_id: 1,
          subject: body.subject,
          reply_message: body.message,
          recipient_email: sampleContact.email,
          email_sent: true,
          sent_by_name: "Primary Admin",
          created_at: "2026-12-10T17:00:00Z",
        };
        savedReplies.unshift(replyRecord);
        return new Response(
          JSON.stringify({
            success: true,
            emailSent: true,
            message: "Reply recorded and emailed to adiphotos2004@gmail.com.",
            reply: replyRecord,
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    renderContactsStandalone();

    await waitFor(() => {
      expect(screen.getByText("Contact Messages Inbox")).toBeInTheDocument();
      expect(screen.getByText("Adi")).toBeInTheDocument();
      expect(screen.getAllByText("Awaiting Reply").length).toBeGreaterThanOrEqual(3);
    });

    fireEvent.change(screen.getByLabelText("Filter by reply status"), {
      target: { value: "PENDING" },
    });
    fireEvent.change(screen.getByLabelText("Filter by subject"), {
      target: { value: "Officer (LMO) & Test Centre (GATC)" },
    });
    fireEvent.change(screen.getByLabelText("Sort enquiries"), {
      target: { value: "oldest" },
    });

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(([reqUrl]) => {
          const u = String(reqUrl);
          return (
            u.includes("/api/contact") &&
            u.includes("status=PENDING") &&
            u.includes("sort=oldest") &&
            u.includes("subject=")
          );
        }),
      ).toBe(true);
    });

    fireEvent.click(screen.getByRole("button", { name: /^View$/i }));

    await waitFor(() => {
      expect(screen.getByText("Contact Enquiry Details")).toBeInTheDocument();
      expect(screen.getByText("Reply via Official Email")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Official Reply Message/i), {
      target: { value: "Your GATC mapping enquiry has been resolved by our desk." },
    });

    fireEvent.click(screen.getByRole("button", { name: /Send Email Reply/i }));

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(
          ([reqUrl, opts]) =>
            String(reqUrl).endsWith("/api/admin/contact-messages/1/reply") &&
            opts?.method === "POST",
        ),
      ).toBe(true);
      expect(
        screen.getByText("Your GATC mapping enquiry has been resolved by our desk."),
      ).toBeInTheDocument();
      expect(screen.getByText("Email Sent")).toBeInTheDocument();
    });
  });

  it("supports admin profile photo upload, verified badge, portal scope info, and saving Admin Settings without duplicate cards", async () => {
    window.localStorage.setItem("maanaksetu-token", "admin-jwt");
    let currentAvatar = null;
    let currentSettings = {
      defaultPageSize: 10,
      defaultLandingRoute: "/admin",
      grievanceSlaDays: 7,
      showVerifiedBadges: true,
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, opts = {}) => {
      const u = String(url);
      if (u.endsWith("/api/auth/me")) {
        return new Response(
          JSON.stringify({
            success: true,
            user: {
              id: 1,
              fullName: "MaanakSetu Administrator",
              email: "admin@maanaksetu.gov.in",
              mobile: "9000000001",
              role: "admin",
              accountStatus: "ACTIVE",
              emailVerified: true,
              avatarUrl: currentAvatar,
              adminSettings: currentSettings,
              mustChangePassword: false,
              staffProfile: {
                employeeId: "ADM-0001",
                designation: "System Administrator",
                department: "Legal Metrology HQ",
                state: "Delhi",
                district: "New Delhi",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.includes("/api/admin/overview")) {
        return new Response(
          JSON.stringify({
            success: true,
            counts: {
              totalUsers: 14,
              businesses: 9,
              totalGrievances: 5,
              grievancesByStatus: { OPEN: 2, IN_REVIEW: 1, RESOLVED: 2, CLOSED: 0 },
              contactMessages: { total: 4, last7Days: 2, last30Days: 4 },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (u.endsWith("/api/auth/profile") && opts.method === "PATCH") {
        const body = JSON.parse(opts.body);
        if (body.avatarUrl !== undefined) {
          currentAvatar = body.avatarUrl;
        }
        if (body.adminSettings) {
          currentSettings = { ...currentSettings, ...body.adminSettings };
        }
        return new Response(
          JSON.stringify({ success: true, message: "Admin dashboard settings saved." }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("{}", { status: 404 });
    });

    const router = renderAdminMemoryApp("/admin/profile");
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText("Admin Profile & Settings")).toBeInTheDocument();
      expect(screen.getByText("Admin Dashboard Scope & Live Status")).toBeInTheDocument();
      expect(screen.getByText("14 Users")).toBeInTheDocument();
      expect(screen.getAllByText("Verified User").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByAltText(/Ministry of Consumer Affairs/i)).toHaveAttribute(
        "src",
        "/images/ministry-emblem.png",
      );
      expect(screen.getByAltText(/MaanakSetu bridge and weighing scales/i)).toHaveAttribute(
        "src",
        "/images/maanaksetu-logo.webp",
      );
    });

    // Ensure duplicate quick-action card descriptions from old design are absent
    expect(screen.queryByText("Update your account password regularly.")).not.toBeInTheDocument();

    // Upload profile photo
    const fileInput = screen.getByLabelText("Upload Photo");
    const pngFile = new File(["fake-png"], "avatar.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [pngFile] } });

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(([reqUrl, opts]) => {
          if (!String(reqUrl).endsWith("/api/auth/profile") || opts?.method !== "PATCH") {
            return false;
          }
          const parsed = JSON.parse(opts.body);
          return (
            typeof parsed.avatarUrl === "string" && parsed.avatarUrl.startsWith("data:image/png")
          );
        }),
      ).toBe(true);
    });

    // Switch to Admin Settings tab and persist settings
    fireEvent.click(screen.getByRole("tab", { name: /Admin Settings/i }));
    await waitFor(() => {
      expect(screen.getByText("Admin Dashboard Preferences & Operations")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Default Table Page Size"), {
      target: { value: "20" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Admin Settings/i }));

    await waitFor(() => {
      expect(
        fetchSpy.mock.calls.some(([reqUrl, opts]) => {
          if (!String(reqUrl).endsWith("/api/auth/profile") || opts?.method !== "PATCH") {
            return false;
          }
          const parsed = JSON.parse(opts.body);
          return parsed.adminSettings?.defaultPageSize === 20;
        }),
      ).toBe(true);
    });
  });
});
