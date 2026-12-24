import { render } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { LanguageProvider } from "../features/language/index.ts";
import { AppProviders } from "../lib/app-providers.tsx";
import { createQueryClient } from "../lib/query-client.ts";

/**
 * Renders `ui` with what app components expect around them: a router (memory history, so
 * `useRouter` and `<Link>` work), a fresh QueryClient and the text in English. Returns the router so a test can assert
 * where a component navigated.
 */
export async function renderWithApp(ui: ReactNode) {
  const queryClient = createQueryClient();
  const router = createRouter({
    routeTree: createRootRoute({ component: () => ui }),
    history: createMemoryHistory(),
  });
  await router.load();
  const result = render(
    <LanguageProvider>
      <AppProviders queryClient={queryClient}>
        <RouterProvider router={router} />
      </AppProviders>
    </LanguageProvider>,
  );
  return { ...result, router, queryClient };
}
