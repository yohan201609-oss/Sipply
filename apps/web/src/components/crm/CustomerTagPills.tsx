"use client";

import { cn } from "@/lib/utils";
import type { CustomerTag } from "@/components/crm/types";

type TagFilter = "Todos" | CustomerTag;

type CustomerTagPillsProps = {
  counts: Record<TagFilter, number>;
  active: TagFilter;
  onChange: (tag: TagFilter) => void;
};

const TAGS: TagFilter[] = ["Todos", "VIP", "Regular", "Nuevo"];

export function CustomerTagPills({ counts, active, onChange }: CustomerTagPillsProps) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1 scroll-smooth">
      <div className="flex w-max min-w-full gap-2">
        {TAGS.map((tag) => {
          const selected = active === tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onChange(tag)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted hover:border-accent/30 hover:text-foreground",
              )}
            >
              {tag} · {counts[tag]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export type { TagFilter };
