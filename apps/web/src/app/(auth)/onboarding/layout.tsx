import { ThemeToggle } from "@/components/theme-toggle";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex h-dvh flex-col overflow-hidden px-4 py-4">
      <div className="absolute right-3 top-3 z-10">
        <ThemeToggle />
      </div>
      <div className="mb-3 flex shrink-0 items-center justify-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-sm font-bold text-accent ring-1 ring-accent/25">
          S
        </span>
        <p className="text-sm font-semibold tracking-tight">Sipply</p>
      </div>
      <div className="mx-auto flex w-full max-w-lg min-h-0 flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}
