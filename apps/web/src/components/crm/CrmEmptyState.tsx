"use client";

import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";

type CrmEmptyStateProps = {
  variant: "empty" | "search";
  searchQuery?: string;
  onClearSearch?: () => void;
  onAddCustomer?: () => void;
};

export function CrmEmptyState({ variant, searchQuery, onClearSearch, onAddCustomer }: CrmEmptyStateProps) {
  if (variant === "search") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/30 px-6 py-12 text-center">
        <Users className="h-12 w-12 text-muted/50" strokeWidth={1.25} />
        <p className="mt-4 text-sm font-medium">No encontramos clientes con &quot;{searchQuery}&quot;</p>
        {onClearSearch ? (
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onClearSearch}>
            Limpiar búsqueda
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/30 px-6 py-12 text-center">
      <Users className="h-12 w-12 text-muted/50" strokeWidth={1.25} />
      <p className="mt-4 text-sm font-medium">Aún no tienes clientes registrados</p>
      <p className="mt-1 max-w-sm text-xs text-muted">Cada reserva puede crear un perfil automáticamente</p>
      {onAddCustomer ? (
        <Button type="button" size="sm" className="mt-4" onClick={onAddCustomer}>
          + Añadir primer cliente
        </Button>
      ) : null}
    </div>
  );
}
