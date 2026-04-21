import { Suspense } from "react";

function LoadingBar() {
  return (
    <div className="mt-4 h-1.5 w-full overflow-hidden rounded bg-muted">
      <div className="h-full w-1/3 animate-pulse rounded bg-primary" />
    </div>
  );
}

export default function Layout({ children }) {
  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-border/70 bg-card/70 p-5 md:p-7">
        <p className="mb-2 inline-flex rounded-full border border-blue-300/30 bg-blue-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-blue-500 dark:text-blue-100">
          Dashboard
        </p>
        <h1 className="gradient-title text-4xl font-bold md:text-6xl">Industry Insights</h1>
      </div>
      <Suspense fallback={<LoadingBar />}>
        {children}
      </Suspense>
    </div>
  );
}
