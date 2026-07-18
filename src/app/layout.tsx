import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import { ActorSwitcher } from "@/components/shell/actor-switcher";
import { featureConfigService } from "@/services/feature-config-service";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Config-Driven Feature Platform",
  description: "Versioned feature configuration, rollout controls, evaluation traces, and audit history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const actors = featureConfigService.listActors();

  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[radial-gradient(circle_at_top,_rgba(255,243,224,0.95),_rgba(241,245,249,1)_55%)] text-slate-950">
        <QueryProvider>
          <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
            <header className="mb-8 flex flex-col gap-4 rounded-[2rem] border border-white/70 bg-white/70 p-6 shadow-[0_20px_70px_rgba(15,23,42,0.08)] backdrop-blur">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-orange-700">
                    Dynamic Product Behavior Platform
                  </p>
                  <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
                    Feature configs with versioning, safe rollout, audit, and explainable evaluation
                  </h1>
                  <p className="max-w-3xl text-sm leading-6 text-slate-600">
                    This build uses mock data on purpose so you can study the codebase without setting up a real database.
                    The architecture still mirrors a production stack: route guards, Zod boundaries, service and repository layers,
                    cache seams, audit logs, and rollback-safe version history.
                  </p>
                </div>
                <ActorSwitcher actors={actors} />
              </div>
            </header>
            <main className="flex-1">{children}</main>
          </div>
        </QueryProvider>
      </body>
    </html>
  );
}
