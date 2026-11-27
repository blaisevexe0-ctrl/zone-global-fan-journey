import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ZONÉ — Official ZONÉ BOY Global Portal | CM ENTERTAINMENT" },
      { name: "description", content: "Official home of ZONÉ BOY by CM ENTERTAINMENT: world tour, ticketing, music, merch and membership." },
      { name: "author", content: "CM ENTERTAINMENT" },
      { property: "og:title", content: "ZONÉ — Official ZONÉ BOY Global Portal" },
      { property: "og:description", content: "World tour, ticketing, music, merch and membership from CM ENTERTAINMENT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
          ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Unbounded:wght@500;700;900&display=swap" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Runs in <head> before any markup or bundle is parsed. A tap on the mobile menu
// button can land before React attaches its handlers (cold load on a slow phone),
// and such a tap is otherwise discarded, so the menu appears dead. Recording it
// here lets the header open the drawer as soon as it mounts.
const EARLY_MENU_TAP = `(function(){document.addEventListener("click",function(e){var el=e.target;if(!el||typeof el.closest!=="function")return;if(!el.closest("[data-mobile-menu-trigger]"))return;if(document.body&&document.body.hasAttribute("data-hydrated"))return;window.__zoneMenuPending=true;},true);})();`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_MENU_TAP }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  // The admin control room has its own chrome (dark sidebar shell), so the public
  // site header and footer are skipped for /admin routes only.
  const isAdminArea = useRouterState({ select: (state) => state.location.pathname.startsWith("/admin") });
  // Runs once React has attached event handlers. Marking the body lets CSS and
  // automated checks wait for an interactive page instead of clicking the
  // server-rendered HTML, where button clicks are silently discarded.
  useEffect(() => {
    document.body?.setAttribute("data-hydrated", "true");
    // A menu tap recorded before hydration (see EARLY_MENU_TAP) is replayed once
    // the header is interactive, so the first tap always opens the drawer.
    const win = window as Window & { __zoneMenuPending?: boolean };
    if (win.__zoneMenuPending) {
      win.__zoneMenuPending = false;
      document.querySelector<HTMLElement>("[data-mobile-menu-trigger]")?.click();
    }
  }, []);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <div className="flex min-h-screen flex-col">
        {!isAdminArea && <Header />}
        <main className="flex-1">
          <Outlet />
        </main>
        {!isAdminArea && <Footer />}
      </div>
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  );
}
