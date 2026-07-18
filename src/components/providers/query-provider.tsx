"use client";

/**
 * What this file does:
 * Supplies a single React Query client to the app.
 * What calls it:
 * The root layout wraps the application with this provider.
 * What it calls:
 * It constructs QueryClient and QueryClientProvider from React Query.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Recreate the query client on every render, which silently destroys caching behavior.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
