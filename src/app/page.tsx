import { FeatureConfigDashboard } from "@/components/feature-configs/feature-config-dashboard";

export default function Home() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
        <section className="rounded-[2rem] border border-white/80 bg-slate-950 p-8 text-slate-50 shadow-[0_25px_80px_rgba(15,23,42,0.2)]">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-orange-300">
            Project summary
          </p>
          <div className="mt-5 space-y-4 text-base leading-7 text-slate-200">
            <p>
              This app is a config-driven feature platform that stores versioned JSON rules, evaluates them per request,
              supports safe percentage rollout, keeps an audit trail, and explains exactly why a rule applied.
            </p>
            <p>
              The major architectural decisions are: structured JSON rules instead of hardcoded logic, service/repository
              separation instead of fat routes, centralized RBAC instead of scattered UI checks, clone-based rollback instead
              of mutating historical versions, and cached active snapshots for runtime evaluation.
            </p>
            <p>
              Multi-tenancy is not included because this project models a single internal platform managing one product surface.
              The boundaries still stay explicit so tenant scoping could be layered in later at the repository and auth context
              seams without rewriting the business logic.
            </p>
            <p>
              Stack choice: Next.js, React, TypeScript, Tailwind, REST APIs, Zod, React Query, and a Prisma schema artifact.
              Persistence is mock-backed by request so the learning flow stays frictionless and the code remains inspectable.
            </p>
          </div>
        </section>

        <section className="rounded-[2rem] border border-amber-200 bg-amber-50 p-8 shadow-[0_20px_70px_rgba(217,119,6,0.12)]">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-700">
            First major decision
          </p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-slate-950">
            Store configs as validated JSON documents, not ad hoc code branches
          </h2>
          <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-700">
            <li>Option 1: hardcode behavior in application code. Easy at first, but every change becomes a deploy.</li>
            <li>Option 2: store arbitrary JSON blobs. Flexible, but it becomes hard to trust, validate, and debug.</li>
            <li>Option 3: store typed rule documents with schema validation and traceable evaluation. This is the choice here.</li>
          </ul>
          <p className="mt-5 text-sm leading-6 text-slate-700">
            A junior engineer often optimizes for &quot;it can be changed later,&quot; a mid-level engineer notices boundary
            clarity, and a senior engineer also worries about traceability, rollback safety, and how operations teams reason
            about live behavior.
          </p>
        </section>
      </div>

      <FeatureConfigDashboard />
    </div>
  );
}
