"use client";

import { CalendarPlus, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Customer } from "@/components/crm/types";

type CustomerRowActionsProps = {
  customer: Customer;
  onView: (customer: Customer) => void;
  onNewReservation: (customer: Customer) => void;
};

export function CustomerRowActions({ customer, onView, onNewReservation }: CustomerRowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label={`Ver detalle de ${customer.name}`}
        onClick={(e) => {
          e.stopPropagation();
          onView(customer);
        }}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label={`Nueva reserva para ${customer.name}`}
        onClick={(e) => {
          e.stopPropagation();
          onNewReservation(customer);
        }}
      >
        <CalendarPlus className="h-4 w-4" />
      </Button>
    </div>
  );
}
