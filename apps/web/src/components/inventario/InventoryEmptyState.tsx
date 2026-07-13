"use client";

import { Box, PackageX, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type InventoryEmptyStateProps = {
  variant: "empty" | "search";
  searchQuery?: string;
  onClearSearch?: () => void;
  onAddProduct?: () => void;
};

export function InventoryEmptyState({
  variant,
  searchQuery,
  onClearSearch,
  onAddProduct,
}: InventoryEmptyStateProps) {
  if (variant === "search") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/30 px-6 py-12 text-center">
        <PackageX className="h-12 w-12 text-muted/60" strokeWidth={1.25} />
        <p className="mt-4 text-sm font-medium">No encontramos &quot;{searchQuery}&quot;</p>
        <p className="mt-1 text-xs text-muted">Prueba con otro nombre o revisa los filtros</p>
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
      <Box className="h-12 w-12 text-muted/60" strokeWidth={1.25} />
      <p className="mt-4 text-sm font-medium">Tu inventario está vacío</p>
      <p className="mt-1 max-w-sm text-xs text-muted">
        Empieza añadiendo los ingredientes y productos que usas a diario
      </p>
      {onAddProduct ? (
        <Button type="button" size="sm" className="mt-4" onClick={onAddProduct}>
          <Plus className="h-4 w-4" />
          Añadir primer producto
        </Button>
      ) : null}
    </div>
  );
}
