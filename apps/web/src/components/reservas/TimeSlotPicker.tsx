"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  DEFAULT_CLOSE_HOUR,
  DEFAULT_OPEN_HOUR,
  SLOT_INTERVAL_MINUTES,
} from "@/components/reservas/types";
import { buildTimeSlots } from "@/lib/reservations-utils";
import { useMemo } from "react";

type TimeSlotPickerProps = {
  value: string;
  onChange: (time: string) => void;
  label?: string;
  openHour?: number;
  closeHour?: number;
};

export function TimeSlotPicker({
  value,
  onChange,
  label = "¿A qué hora llegan?",
  openHour = DEFAULT_OPEN_HOUR,
  closeHour = DEFAULT_CLOSE_HOUR,
}: TimeSlotPickerProps) {
  const reduceMotion = useReducedMotion();
  const slots = useMemo(
    () => buildTimeSlots(openHour, closeHour, SLOT_INTERVAL_MINUTES),
    [openHour, closeHour],
  );

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        <AnimatePresence mode="popLayout">
          {slots.map((slot) => {
            const selected = value === slot;
            return (
              <motion.button
                key={slot}
                type="button"
                layout={!reduceMotion}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.15 }}
                onClick={() => onChange(slot)}
                className={cn(
                  "rounded-lg border px-2 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-background hover:border-accent/30 hover:bg-accent/5",
                )}
              >
                {slot}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
