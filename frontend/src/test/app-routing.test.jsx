import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  rootRouteId,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NotFoundPage } from "@/components/common/NotFoundPage";
import { SiteProvider } from "@/i18n/SiteProvider";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the /forgot-password route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/forgot-password");

    expect(matches.at(-1)?.routeId).toBe("/forgot-password");
  });

  it("renders MaanakSetu 404 page for unknown paths like /info", async () => {
    const root = createRootRoute({
      component: () => (
        <QueryClientProvider client={new QueryClient()}>
          <SiteProvider>
            <Outlet />
          </SiteProvider>
        </QueryClientProvider>
      ),
      notFoundComponent: () => <NotFoundPage />,
    });
    const home = createRoute({
      getParentRoute: () => root,
      path: "/",
      component: () => <div>Home</div>,
    });
    const infoPage = createRoute({
      getParentRoute: () => root,
      path: "/info/$page",
      component: () => <div>Info</div>,
    });
    const login = createRoute({
      getParentRoute: () => root,
      path: "/login",
      component: () => <div>Login</div>,
    });
    const register = createRoute({
      getParentRoute: () => root,
      path: "/register",
      component: () => <div>Register</div>,
    });
    const contact = createRoute({
      getParentRoute: () => root,
      path: "/contact",
      component: () => <div>Contact</div>,
    });

    const router = createRouter({
      routeTree: root.addChildren([home, infoPage, login, register, contact]),
      history: createMemoryHistory({ initialEntries: ["/info"] }),
    });
    await router.load();
    render(<RouterProvider router={router} />);

    await waitFor(() => {
      expect(screen.getByText(/404 — Page Not Found/i)).toBeInTheDocument();
      expect(screen.getByText("/info")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Go to Home/i })).toHaveAttribute("href", "/");
      expect(screen.getByRole("link", { name: /Verify Certificate/i })).toHaveAttribute(
        "href",
        "/info/verify",
      );
    });
  });
});
