import { getCoverLetters } from "@/actions/cover-letter";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import CoverLetterList from "./_components/cover-letter-list";

export default async function CoverLetterPage() {
  const coverLetters = await getCoverLetters();

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-border/70 bg-card/70 p-5 md:flex-row md:items-center md:p-7">
        <div>
          <p className="mb-2 inline-flex rounded-full border border-blue-300/30 bg-blue-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-blue-500 dark:text-blue-100">
            Cover Letter Studio
          </p>
          <h1 className="text-4xl font-bold gradient-title md:text-6xl">My Cover Letters</h1>
        </div>
        <Link href="/ai-cover-letter/new">
          <Button className="rounded-xl">
            <Plus className="h-4 w-4 mr-2" />
            Create New
          </Button>
        </Link>
      </div>

      <CoverLetterList coverLetters={coverLetters} />
    </div>
  );
}
