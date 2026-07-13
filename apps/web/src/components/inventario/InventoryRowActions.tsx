"use client";

import { ArrowUpDown, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InventoryItem } from "@/components/inventario/types";

type InventoryRowActionsProps = {
  item: InventoryItem;
  onEdit: (item: InventoryItem) => void;
  onAdjust: (item: InventoryItem) => void;
};

export function InventoryRowActions({ item, onEdit, onAdjust }: InventoryRowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label={`Editar ${item.product}`}
        onClick={() => onEdit(item)}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label={`Ajustar stock de ${item.product}`}
        onClick={() => onAdjust(item)}
      >
        <ArrowUpDown className="h-4 w-4" />
      </Button>
    </div>
  );
}
