import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import Header from "@/components/ui/header.jsx";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { dark } from "@clerk/themes";

export const metadata = {
  title: "AI Career Coach",
  description:
    "AI-powered career coaching platform for interview prep, resume building, and professional growth.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      appearance={{ baseTheme: dark }}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="icon" href="/nexio-ai-logo.svg" sizes="any" />
        </head>
        <body className="relative font-sans antialiased">
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <Header />
            <main className="min-h-screen pt-20">{children}</main>
            <Toaster richColors />

            <footer className="border-t border-border/70 bg-background/70 py-10 backdrop-blur">
              <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
                <p>Built for focuser career growth and help!!!</p>
              </div>
            </footer>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
