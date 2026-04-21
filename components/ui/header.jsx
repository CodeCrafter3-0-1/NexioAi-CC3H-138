"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  PenBox,
  LayoutDashboard,
  FileText,
  GraduationCap,
  ChevronDown,
  StarsIcon,
  BarChart3,
  FileUp,
} from "lucide-react";
import Link from "next/link";
import {
  ClerkLoaded,
  ClerkLoading,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ThemeToggle from "@/components/ui/theme-toggle";

export default function Header() {
  const [authLoadTimedOut, setAuthLoadTimedOut] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setAuthLoadTimedOut(true);
    }, 6000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <header className="fixed top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <nav className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="shrink-0 group">
          <div className="logo-wordmark flex items-end gap-1">
            <span className="logo-main">NEXIO</span>
            <span className="logo-sub">AI</span>
          </div>
        </Link>

        <div className="hidden items-center gap-7 text-sm text-foreground/80 lg:flex">
          <Link href="/dashboard" className="transition-colors hover:text-foreground">
            Insights
          </Link>
          <Link href="/resume" className="transition-colors hover:text-foreground">
            Resume
          </Link>
          <Link href="/interview" className="transition-colors hover:text-foreground">
            Interview Prep
          </Link>
          <Link href="/ai-cover-letter" className="transition-colors hover:text-foreground">
            Cover Letters
          </Link>
        </div>

        <div className="flex items-center space-x-2 md:space-x-3">
          <ThemeToggle />
          <ClerkLoading>
            {authLoadTimedOut ? (
              <Link href="/sign-in">
                <Button variant="outline" className="border-border bg-background/70 text-foreground hover:bg-accent">
                  Sign In
                </Button>
              </Link>
            ) : (
              <Button variant="outline" disabled className="border-border bg-background/70 text-muted-foreground">
                Loading...
              </Button>
            )}
          </ClerkLoading>

          <ClerkLoaded>
            <SignedIn>
              <Link href="/dashboard">
                <Button
                  variant="outline"
                  className="hidden items-center gap-2 border-blue-300/40 bg-blue-400/10 text-blue-100 hover:bg-blue-400/20 dark:text-blue-100 md:inline-flex"
                >
                  <BarChart3 className="h-4 w-4" />
                  Industry Insights
                </Button>
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="flex items-center gap-2 bg-blue-500 text-slate-950 hover:bg-blue-400">
                    <StarsIcon className="h-4 w-4" />
                    <span className="hidden md:block">Growth Tools</span>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 border-border bg-popover text-popover-foreground">
                  <DropdownMenuItem asChild>
                    <Link href="/resume" className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Build Resume
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/ai-cover-letter" className="flex items-center gap-2">
                      <PenBox className="h-4 w-4" />
                      Cover Letter
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/interview" className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      Interview Prep
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/resume-fetcher" className="flex items-center gap-2">
                      <FileUp className="h-4 w-4" />
                      Resume Fetcher
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/skill-matcher" className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Skill Matcher & Path
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <UserButton afterSignOutUrl="/" />
            </SignedIn>

            <SignedOut>
              <Link href="/sign-in">
                <Button variant="outline" className="border-border bg-background/70 text-foreground hover:bg-accent">
                  Sign In
                </Button>
              </Link>
            </SignedOut>
          </ClerkLoaded>
        </div>
      </nav>
    </header>
  );
}
