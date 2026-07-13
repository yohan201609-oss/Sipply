"use client";

import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type CriticalBannerProps = {
  count: number;
  onViewCritical: () => void;
};

export function CriticalBanner({ count, onViewCritical }: CriticalBannerProps) {
  if (count <= 0) return null;

  return (
    <Alert variant="destructive" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
        <div>
          <AlertTitle>
            {count} producto{count === 1 ? "" : "s"} en nivel crítico
          </AlertTitle>
          <AlertDescription>Necesitan reabastecimiento urgente.</AlertDescription>
        </div>
      </div>
      <Button type="button" variant="outline" size="sm" className="shrink-0 border-red-500/40 bg-background/80" onClick={onViewCritical}>
        Ver productos críticos →
      </Button>
    </Alert>
  );
}
