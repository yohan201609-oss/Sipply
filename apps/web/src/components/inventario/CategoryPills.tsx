"use client";

import { cn } from "@/lib/utils";

type CategoryPillsProps = {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
};

export function CategoryPills({ categories, active, onChange }: CategoryPillsProps) {
  const all = ["Todas", ...categories.filter((c) => c !== "Todas")];

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1 scroll-smooth">
      <div className="flex w-max min-w-full gap-2">
        {all.map((cat) => {
          const selected = active === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChange(cat)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted hover:border-accent/30 hover:text-foreground",
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>
    </div>
  );
}
