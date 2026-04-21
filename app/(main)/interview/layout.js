import { Suspense } from "react";

function LoadingBar() {
  return (
    <div className="mt-4 h-1.5 w-full overflow-hidden rounded bg-gray-200">
      <div className="h-full w-1/3 animate-pulse rounded bg-gray-500" />
    </div>
  );
}

export default function Layout({ children }) {
  return (
    <div className="px-5">
      <Suspense fallback={<LoadingBar />}>{children}</Suspense>
    </div>
  );
}
