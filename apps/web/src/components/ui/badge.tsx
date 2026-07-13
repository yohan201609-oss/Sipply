import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-accent/15 text-accent",
        secondary: "border-transparent bg-foreground/10 text-foreground",
        outline: "border-border text-foreground",
        success: "border-emerald-500/20 bg-emerald-500/15 text-emerald-700 dark:border-emerald-500/20 dark:text-emerald-400",
        warning: "border-amber-500/20 bg-amber-500/15 text-amber-800 dark:border-amber-500/20 dark:text-amber-400",
        destructive: "border-red-500/20 bg-red-500/15 text-red-700 dark:border-red-500/20 dark:text-red-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
