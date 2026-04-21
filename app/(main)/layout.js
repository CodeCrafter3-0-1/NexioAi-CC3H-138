"use client";

import { usePathname } from "next/navigation";

export default function MainLayout({ children }) {
  const pathname = usePathname();

  if (pathname?.startsWith("/onboarding")) {
    return children;
  }

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_10%_0%,rgba(59,130,246,0.12),transparent_34%),radial-gradient(circle_at_90%_8%,rgba(14,165,233,0.1),transparent_32%)]" />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
