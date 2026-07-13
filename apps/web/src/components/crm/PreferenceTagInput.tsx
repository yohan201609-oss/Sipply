"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SUGGESTED_TAGS = ["Sin gluten", "Ventana", "Mesa tranquila", "Cumpleañero frecuente"];

type PreferenceTagInputProps = {
  tags: string[];
  onChange: (tags: string[]) => void;
};

export function PreferenceTagInput({ tags, onChange }: PreferenceTagInputProps) {
  const [draft, setDraft] = useState("");

  const addTag = (raw: string) => {
    const tag = raw.trim();
    if (!tag || tags.includes(tag)) return;
    onChange([...tags, tag]);
    setDraft("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tags.length === 0 ? (
          <p className="text-xs text-muted">Sin preferencias registradas.</p>
        ) : (
          tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pl-2.5 pr-1">
              {tag}
              <button
                type="button"
                className="rounded-md p-0.5 hover:bg-foreground/10"
                aria-label={`Quitar ${tag}`}
                onClick={() => onChange(tags.filter((t) => t !== tag))}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))
        )}
      </div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Añadir preferencia…"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag(draft);
            }
          }}
        />
        <Button type="button" variant="secondary" size="icon" className="shrink-0" onClick={() => addTag(draft)}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).map((tag) => (
          <button
            key={tag}
            type="button"
            className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted hover:border-accent/30 hover:text-foreground"
            onClick={() => addTag(tag)}
          >
            + {tag}
          </button>
        ))}
      </div>
    </div>
  );
}
