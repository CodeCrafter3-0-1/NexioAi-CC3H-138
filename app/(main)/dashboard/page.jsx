import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/app/lib/prisma";
import { isDatabaseConnectivityError } from "@/app/lib/db-errors";
import { getIndustryInsights } from "@/actions/dashboard.js";
import DashboardView from "./_components/DashboardView";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }) {
  const industryParam = String(searchParams?.industry || "General");
  const regionParam = String(searchParams?.region || "US");
  const forceRefresh = String(searchParams?.forceRefresh || "0") === "1";
  const { userId } = await auth();
  const insights = await getIndustryInsights({
    industry: industryParam,
    region: regionParam,
    forceRefresh,
  });

  if (!userId) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <div className="mx-auto max-w-2xl rounded-2xl border border-cyan-900/70 bg-zinc-950/80 p-6 text-center">
          <h1 className="text-2xl font-semibold text-zinc-100">Demo Insights Mode</h1>
          <p className="mt-2 text-sm text-zinc-400">
            We could not detect your session. Sign in to unlock your personalized dashboard.
          </p>
          <Link
            href="/sign-in?redirect_url=/dashboard"
            className="mt-5 inline-flex rounded-lg bg-cyan-500 px-4 py-2 font-medium text-zinc-950 hover:bg-cyan-400"
          >
            Sign In to Personalize
          </Link>
        </div>

        <DashboardView insights={insights} />
      </div>
    );
  }

  let user = null;
  let dbConnectivityIssue = false;
  try {
    user = await db.user.findUnique({
      where: { clerkUserId: userId },
      select: { skills: true },
    });
  } catch (error) {
    if (isDatabaseConnectivityError(error)) {
      dbConnectivityIssue = true;
    } else {
      throw error;
    }
  }

  if (!dbConnectivityIssue && (!Array.isArray(user?.skills) || user.skills.length === 0)) {
    redirect("/onboarding");
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-4">
      {dbConnectivityIssue && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-100">
          Live profile sync is temporarily unavailable (database connection issue). Showing best-available insights snapshot.
        </div>
      )}
      <DashboardView insights={insights} />
    </div>
  );
}
