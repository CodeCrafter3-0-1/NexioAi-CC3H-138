export default function AuthLayout({ children }) {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-zinc-950 via-zinc-950 to-black" />
      <div className="absolute -top-36 left-1/2 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center justify-center px-4 py-10">
        {children}
      </div>
    </div>
  );
}
