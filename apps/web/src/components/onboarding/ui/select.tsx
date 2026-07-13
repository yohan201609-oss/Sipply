"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string };

export type SelectOptionGroup = { label: string; options: SelectOption[] };

type OnboardingSelectProps = {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectOptionGroup[];
  placeholder?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  className?: string;
};

export function OnboardingSelect({
  id,
  value,
  onValueChange,
  options,
  groups,
  placeholder = "Seleccionar…",
  disabled,
  "aria-invalid": ariaInvalid,
  className,
}: OnboardingSelectProps) {
  const flatOptions = React.useMemo(() => {
    if (options) return options;
    return groups?.flatMap((g) => g.options) ?? [];
  }, [options, groups]);

  const selectedLabel = flatOptions.find((o) => o.value === value)?.label ?? placeholder;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        id={id}
        disabled={disabled}
        aria-invalid={ariaInvalid}
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          !value && "text-muted",
          ariaInvalid && "border-red-500/50 focus-visible:ring-red-500/40",
          className,
        )}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="z-50 max-h-72 min-w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg backdrop-blur-xl"
          sideOffset={4}
          align="start"
        >
          {options
            ? options.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  selected={value === option.value}
                  onSelect={onValueChange}
                />
              ))
            : groups?.map((group) => (
                <React.Fragment key={group.label}>
                  <DropdownMenu.Label className="px-2 py-1.5 text-xs font-medium text-muted">
                    {group.label}
                  </DropdownMenu.Label>
                  {group.options.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      label={option.label}
                      selected={value === option.value}
                      onSelect={onValueChange}
                    />
                  ))}
                </React.Fragment>
              ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function SelectItem({
  value,
  label,
  selected,
  onSelect,
}: {
  value: string;
  label: string;
  selected: boolean;
  onSelect: (value: string) => void;
}) {
  return (
    <DropdownMenu.Item
      className={cn(
        "relative flex cursor-pointer select-none items-center rounded-md px-8 py-2 text-sm outline-none focus:bg-foreground/5 data-[highlighted]:bg-foreground/5",
        selected && "bg-accent/10 font-medium",
      )}
      onSelect={() => onSelect(value)}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        {selected ? <Check className="h-4 w-4 text-accent" /> : null}
      </span>
      {label}
    </DropdownMenu.Item>
  );
}
